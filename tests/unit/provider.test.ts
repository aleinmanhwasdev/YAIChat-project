import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CharacterId } from '../../src/domain/characters';
import { characters } from '../../src/domain/characters';
import type { Conversation, ErrorCode, Message, Mode, Profile } from '../../src/domain/models';
import type { NativeBridge } from '../../src/services/native';
import { personalities, personalityInstruction } from '../../src/personalities';
import { GeminiProvider } from '../../src/services/provider';
import { ChatService } from '../../src/services/chat';
import { Repository, directory } from '../../src/storage/repository';
import { MemoryFiles } from '../helpers';

// Replace only the native transport. The production provider, request composition,
// ChatService and repository all execute normally, with no credentials or network.
const generate = vi.hoisted(() => vi.fn<NativeBridge['generate']>());
vi.mock('../../src/services/native', () => ({ isAndroid: true, Native: { generate } }));
const profile: Profile = { schemaVersion: 1, name: 'Perfil no enviado', chatName: 'Aster', avatar: 'flower' };
const modes: Mode[] = ['personaje','general'];
const combinations = characters.flatMap(c => modes.map(mode => ({ character:c.id, mode })));
const latestRequest = () => generate.mock.calls.at(-1)![0];
const message = (role: Message['role'], text: string, status: Message['status'] = 'sent'): Message => ({ id:crypto.randomUUID(), role, text, status, createdAt:new Date().toISOString() });
async function setup() {
  const files = new MemoryFiles(), repo = new Repository(files);
  await repo.initialize();
  return { files, repo, service:new ChatService(repo,new GeminiProvider()) };
}

beforeEach(() => generate.mockReset().mockResolvedValue({ text:'Respuesta exclusiva de las pruebas', sources:[], truncated:false }));

describe('personality instructions sent through the actual Gemini provider', () => {
  it.each(combinations)('sends $character / $mode via systemInstruction on the native boundary', async ({character,mode}) => {
    const { repo, files, service } = await setup(), chat = await repo.create(character,mode);
    chat.messages.push(message('user','Mensaje previo del usuario'), message('model','Respuesta previa del personaje'));
    await repo.save(chat);
    await service.send(chat,profile,'Pregunta actual',() => {});
    const request = latestRequest(), p = personalities[character];
    expect(generate).toHaveBeenCalledTimes(1);
    expect(request.requestId).toBe(chat.id);
    expect(request.systemInstruction).toContain(personalityInstruction(character));
    expect(request.systemInstruction).toContain(p.canonicalIdentity);
    expect(request.systemInstruction).toContain(mode === 'general' ? 'MODO GENERAL:' : 'MODO PERSONAJE:');
    expect(request.systemInstruction).not.toContain(mode === 'general' ? 'MODO PERSONAJE:' : 'MODO GENERAL:');
    expect(request.systemInstruction).toContain(JSON.stringify(profile.chatName));
    expect(request.systemInstruction).not.toContain(profile.name);
    expect(request.contents).toEqual([
      { role:'user', parts:[{ text:'Mensaje previo del usuario' }] },
      { role:'model', parts:[{ text:'Respuesta previa del personaje' }] },
      { role:'user', parts:[{ text:'Pregunta actual' }] },
    ]);
    for (const other of characters.filter(c => c.id !== character)) expect(request.systemInstruction).not.toContain(personalities[other.id].canonicalIdentity);
    const contentsText = JSON.stringify(request.contents);
    expect(contentsText).not.toContain('IDENTIDAD CANÓNICA:');
    expect(contentsText).not.toContain('MODO GENERAL:'); expect(contentsText).not.toContain('MODO PERSONAJE:');
    const stored = JSON.parse(files.data.get(`${directory(character)}/chat_${chat.id}.json`)!);
    expect(stored.messages).toHaveLength(4); expect(stored.mode).toBe(mode);
    expect(stored).not.toHaveProperty('personality'); expect(stored).not.toHaveProperty('systemInstruction');
    expect(JSON.stringify(stored)).not.toContain(p.canonicalIdentity);
  });

  it('reconstructs full instructions and the current name on every subsequent request', async () => {
    const { repo, service } = await setup(); let chat = await repo.create('raiden','personaje');
    await service.send(chat,profile,'Primera pregunta',c => { chat = c; });
    const first = latestRequest();
    await service.send(chat,{ ...profile, chatName:'Nébula' },'Segunda pregunta',c => { chat = c; });
    const second = latestRequest();
    expect(generate).toHaveBeenCalledTimes(2);
    for (const request of [first,second]) expect(request.systemInstruction).toContain(personalityInstruction('raiden'));
    expect(first.systemInstruction).toContain('"Aster"');
    expect(second.systemInstruction).toContain('"Nébula"'); expect(second.systemInstruction).not.toContain('"Aster"');
    expect(second.contents.map(c => c.role)).toEqual(['user','model','user']);
    expect(second.contents.at(-1)?.parts[0].text).toBe('Segunda pregunta');
  });

  it('starts a second chat without any of the first chat’s 200 messages or emotional state', async () => {
    const { repo, service } = await setup(), snapshot = JSON.stringify(personalities);
    const first = await repo.create('varesa','personaje');
    first.messages = Array.from({length:200},(_,i) => message(i % 2 ? 'model' : 'user',`HISTORIA_Y_CONFIANZA_SOLO_A_${i}`));
    await repo.save(first);
    await service.send(first,profile,'Continuar solo A',() => {});
    const firstSystem = latestRequest().systemInstruction;
    const preserved = await repo.load('varesa',first.id);
    const second = await repo.create('varesa','personaje');
    expect(second.messages).toEqual([]);
    await service.send(second,profile,'Primer mensaje del chat B',() => {});
    const request = latestRequest();
    expect(request.requestId).toBe(second.id);
    expect(request.systemInstruction).toBe(firstSystem);
    expect(request.contents).toEqual([{ role:'user', parts:[{text:'Primer mensaje del chat B'}] }]);
    expect(JSON.stringify(request)).not.toContain('HISTORIA_Y_CONFIANZA_SOLO_A');
    expect(await repo.load('varesa',first.id)).toEqual(preserved);
    expect(preserved.messages).toHaveLength(202);
    expect(JSON.stringify(personalities)).toBe(snapshot);
  });

  it('never includes another character’s history when switching back and forth', async () => {
    const { repo, service } = await setup();
    const saved = new Map<CharacterId, Conversation>();
    for (const character of characters) {
      let chat = await repo.create(character.id,'general');
      await service.send(chat,profile,`DATO_SOLO_${character.id}`,c => { chat = c; });
      saved.set(character.id,chat);
    }
    for (const character of characters) {
      const chat = saved.get(character.id)!;
      await service.send(chat,profile,`Continuar ${character.id}`,() => {});
      const request = latestRequest(), text = JSON.stringify(request.contents);
      expect(text).toContain(`DATO_SOLO_${character.id}`);
      for (const other of characters.filter(c => c.id !== character.id)) expect(text).not.toContain(`DATO_SOLO_${other.id}`);
      expect(request.systemInstruction).toContain(personalityInstruction(character.id));
    }
  });

  it.each<ErrorCode>(['INVALID_KEY','QUOTA','TIMEOUT','SERVICE_UNAVAILABLE','SERVER_TIMEOUT','CONNECT_TIMEOUT','READ_TIMEOUT','DNS_ERROR','TLS_ERROR','JSON_INVALID','EMPTY_RESPONSE','BLOCKED'])('preserves %s and regenerates instructions on retry without duplicate input', async code => {
    const { repo, service } = await setup(); let chat = await repo.create('yae','general');
    generate.mockRejectedValueOnce({ code });
    await service.send(chat,profile,'Pregunta conservada',c => { chat = c; });
    expect(chat.messages).toHaveLength(1); expect(chat.messages[0].error).toBe(code);
    const userId = chat.messages[0].id;
    await service.send(chat,{ ...profile, chatName:'Nombre actualizado' },'',c => { chat = c; },true);
    expect(chat.messages.filter(m => m.role === 'user').map(m => m.id)).toEqual([userId]);
    const request = latestRequest();
    expect(request.systemInstruction).toContain(personalityInstruction('yae'));
    expect(request.systemInstruction).toContain('"Nombre actualizado"');
    expect(request.contents).toEqual([{ role:'user', parts:[{text:'Pregunta conservada'}] }]);
    expect(chat.messages.at(-1)?.role).toBe('model');
  });
});
