import { describe, it, expect, vi } from 'vitest';
import { Repository } from '../../src/storage/repository';
import { MemoryFiles } from '../helpers';
import { ChatService } from '../../src/services/chat';
import { AppError, explain } from '../../src/services/errors';
import { buildContext, systemInstruction } from '../../src/services/context';
import type { Conversation, Profile, ErrorCode } from '../../src/domain/models';
const profile: Profile = { schemaVersion: 1, name: 'Luna', chatName: 'Sol', avatar: 'flower' };
async function setup() { const files = new MemoryFiles(), repo = new Repository(files); await repo.initialize(); const chat = await repo.create('yae','general'); return { repo, chat, files }; }
describe('real send orchestration with a test-only provider', () => {
  it('saves user input before the request and persists the response', async () => {
    const {repo,chat} = await setup(); const generate = vi.fn(async (c: Conversation) => {
      expect((await repo.load('yae',chat.id)).messages[0].text).toBe('Hola'); expect(c.messages).toHaveLength(1);
      return { text: '**Respuesta de prueba**', sources: [], truncated: false };
    });
    let value = chat; await new ChatService(repo,{generate}).send(chat,profile,'Hola', c => { value = c; });
    expect(value.messages.map(m => m.role)).toEqual(['user','model']); expect((await repo.load('yae',chat.id)).messages).toHaveLength(2);
  });
  it.each<ErrorCode>(['NO_KEY','INVALID_KEY','OFFLINE','QUOTA','MODEL_UNAVAILABLE','TIMEOUT','BLOCKED','SERVICE','UNSUPPORTED','SERVICE_UNAVAILABLE','SERVER_TIMEOUT','CONNECT_TIMEOUT','READ_TIMEOUT','DNS_ERROR','TLS_ERROR','JSON_INVALID','EMPTY_RESPONSE','DIAGNOSTIC_ACTIVE'])('keeps input and shows %s without fake responses', async code => {
    const {repo,chat} = await setup(); let value = chat;
    const generate = vi.fn().mockRejectedValue(new AppError(code));
    const svc = new ChatService(repo,{generate}); await svc.send(chat,profile,'Pregunta',c => { value = c; });
    expect(value.messages).toHaveLength(1); expect(value.messages[0].status).toBe('failed'); expect(value.messages[0].error).toBe(code); expect(explain(new AppError(code))).not.toContain('secret');
    generate.mockResolvedValue({ text: 'Ahora sí', sources: [], truncated: false });
    await svc.send(value,profile,'',c => { value = c; },true);
    expect(value.messages).toHaveLength(2); expect(value.messages.filter(m => m.role === 'user')).toHaveLength(1);
  });
  it('prevents accidental duplicate requests in one chat', async () => {
    const {repo,chat} = await setup(); let release!: () => void;
    const generate = vi.fn(async () => { await new Promise<void>(r => { release = r; }); return { text: 'R', sources: [], truncated: false }; });
    const svc = new ChatService(repo,{generate}); const pending = svc.send(chat,profile,'Uno',() => {});
    await expect(svc.send(chat,profile,'Dos',() => {})).rejects.toMatchObject({ code: 'BUSY' });
    await vi.waitFor(() => expect(generate).toHaveBeenCalledTimes(1)); release(); await pending;
    expect((await repo.load('yae',chat.id)).messages).toHaveLength(2);
  });
  it('does not call the provider when the user message cannot be saved', async () => {
    const {repo,chat,files} = await setup(); files.failPath = `characters/yae_miko/chats/chat_${chat.id}.json`;
    const generate = vi.fn(); await expect(new ChatService(repo,{generate}).send(chat,profile,'Pregunta',() => {})).rejects.toThrow();
    expect(generate).not.toHaveBeenCalled();
  });
  it('keeps a received reply visible if final persistence fails', async () => {
    const {repo,chat,files} = await setup(); let value = chat;
    const generate = async () => { files.failPath = `characters/yae_miko/chats/chat_${chat.id}.json`; return { text: 'Respuesta recibida', sources: [], truncated: false }; };
    await expect(new ChatService(repo,{generate}).send(chat,profile,'Hola',c => { value = c; })).rejects.toMatchObject({ code: 'STORAGE' });
    expect(value.messages.at(-1)?.text).toBe('Respuesta recibida');
  });
});
describe('context and independent personality instructions', () => {
  it('keeps bounded complete turns, roles and all local history', async () => {
    const {chat} = await setup();
    for (let i=0;i<15;i++) for (const role of ['user','model'] as const) chat.messages.push({ id: crypto.randomUUID(), role, text: `${i}-${role}`.padEnd(1000,'x'), createdAt: chat.createdAt, status: 'sent' });
    chat.messages.push({ id: crypto.randomUUID(), role: 'user', text: 'Última pregunta', createdAt: chat.createdAt, status: 'pending' });
    const context = buildContext(chat,5000);
    expect(context[0].role).toBe('user'); expect(context.at(-1)?.parts[0].text).toBe('Última pregunta'); expect(context.reduce((n,c) => n+c.parts[0].text.length,0)).toBeLessThanOrEqual(5000); expect(chat.messages).toHaveLength(31);
  });
  it('starts new conversations without cross-chat memory and separates accuracy from roleplay', async () => {
    const {chat} = await setup(); expect(buildContext(chat)).toEqual([]);
    const general = systemInstruction(chat,profile), roleplay = systemInstruction({ ...chat, mode:'personaje' },profile);
    expect(general).toContain('MODO GENERAL'); expect(general).toContain('exactitud'); expect(general).toContain('Sol'); expect(general).not.toContain('Luna'); expect(roleplay).toContain('MODO PERSONAJE');
    expect(systemInstruction({ ...chat, character: 'raiden' },profile).toLowerCase()).toContain('serena'); expect(systemInstruction({ ...chat, character: 'varesa' },profile)).toContain('alegre');
  });
});
