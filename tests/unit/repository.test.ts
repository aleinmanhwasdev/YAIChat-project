import { describe, it, expect } from 'vitest';
import { Repository, directory } from '../../src/storage/repository';
import { MemoryFiles } from '../helpers';
import { parseChat, type Profile } from '../../src/domain/models';

const profile: Profile = { schemaVersion: 1, name: 'Luna', chatName: 'Sol', avatar: 'leaf' };
describe('private JSON repository', () => {
  it('starts with no profile, no chats and no seed files', async () => {
    const files = new MemoryFiles(), repo = new Repository(files);
    const initial = await repo.initialize();
    expect(initial.profile).toBeNull(); expect(initial.chats).toEqual([]); expect(files.data.size).toBe(0);
  });
  it('persists independent profile names and validates schema', async () => {
    const f = new MemoryFiles(), r = new Repository(f); await r.initialize(); await r.saveProfile(profile);
    expect((await new Repository(f).initialize()).profile).toEqual(profile);
    await expect(r.saveProfile({ ...profile, name: ' ' })).rejects.toThrow();
    expect((await new Repository(f).initialize()).profile).toEqual(profile);
  });
  it('isolates characters, modes and empty conversations across restarts', async () => {
    const f = new MemoryFiles(), r = new Repository(f); await r.initialize();
    const a = await r.create('varesa','personaje'), b = await r.create('yae','general'), c = await r.create('raiden','general');
    expect(new Set([a.id,b.id,c.id]).size).toBe(3);
    const again = new Repository(f); expect((await again.initialize()).chats).toHaveLength(3);
    expect((await again.load('yae',b.id)).messages).toEqual([]);
    expect((await again.load('yae',b.id)).mode).toBe('general');
    await expect(again.load('varesa',b.id)).rejects.toThrow();
    expect(directory('yae')).toBe('characters/yae_miko/chats');
  });
  it('renames and deletes only the intended conversation', async () => {
    const f = new MemoryFiles(), r = new Repository(f); await r.initialize();
    const a = await r.create('varesa','personaje'), b = await r.create('varesa','general');
    await r.rename('varesa',a.id,'Mi historia'); await r.remove('varesa',b.id);
    const next = new Repository(f); expect((await next.initialize()).chats.map(c => c.title)).toEqual(['Mi historia']);
    await expect(next.load('varesa',b.id)).rejects.toThrow();
  });
  it('repairs a damaged index, isolates corrupt JSON and never overwrites damaged chats', async () => {
    const f = new MemoryFiles(), r = new Repository(f); await r.initialize();
    const a = await r.create('varesa','personaje'), b = await r.create('yae','general');
    const badPath = `${directory('yae')}/chat_${b.id}.json`; f.data.set(badPath,'{broken'); f.data.set('index.json','broken');
    const next = new Repository(f), state = await next.initialize();
    expect(state.chats.map(c => c.id)).toEqual([a.id]); expect(state.warnings.length).toBeGreaterThan(0); expect(f.data.get(badPath)).toBe('{broken');
  });
  it('loads indexes without loading whole message histories', async () => {
    const f = new MemoryFiles(), r = new Repository(f); await r.initialize(); await r.create('varesa','personaje');
    f.reads = []; await new Repository(f).initialize();
    expect(f.reads.filter(p => p.startsWith('characters/'))).toEqual([]);
  });
  it('recovers an orphaned chat if a crash prevented its index write', async () => {
    const f = new MemoryFiles(), r = new Repository(f); await r.initialize(); f.failPath = 'index.json';
    const c = await r.create('raiden','general'); f.failPath = '';
    expect((await new Repository(f).initialize()).chats[0].id).toBe(c.id);
  });
  it('serializes concurrent mutations and preserves both chats', async () => {
    const f = new MemoryFiles(), r = new Repository(f); await r.initialize();
    await Promise.all([r.create('varesa','general'), r.create('varesa','personaje')]);
    expect((await new Repository(f).initialize()).chats).toHaveLength(2);
  });
  it('recovers interrupted requests without automatically calling the provider', async () => {
    const f = new MemoryFiles(), r = new Repository(f); await r.initialize(); const c = await r.create('raiden','general');
    c.messages.push({ id: crypto.randomUUID(), role: 'user', text: 'Pregunta', status: 'pending', createdAt: c.createdAt });
    const loaded = parseChat(JSON.stringify(c),'raiden',c.id);
    expect(loaded.messages[0].status).toBe('failed'); expect(loaded.messages[0].text).toBe('Pregunta');
  });
  it('rejects path traversal and incompatible record versions', async () => {
    const r = new Repository(new MemoryFiles()); await expect(r.load('varesa','../credentials')).rejects.toThrow();
    const c = await r.create('raiden','general'); expect(() => parseChat(JSON.stringify({ ...c, schemaVersion: 20 }),'raiden',c.id)).toThrow();
  });
});
