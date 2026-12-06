import { characters } from '../domain/characters';
import { isId } from '../domain/models';
import type { CharacterEntry, Memory } from '../domain/yaichat';
import { AlphaNative } from '../services/alpha-native';
import { isAndroid } from '../services/native';

const builtins = characters.map(({id, name}) => ({ id, name, builtin: true, personality: '', definition: '' }));
const characterKey = 'yaichat:characters';
const memoryKey = (character: string) => `yaichat:memories:${character}`;

function read<T>(name: string): T[] {
  return JSON.parse(localStorage.getItem(name) ?? '[]') as T[];
}

export const personas = {
  async list(): Promise<CharacterEntry[]> {
    return isAndroid ? (await AlphaNative.listCharacters()).items : [...builtins, ...read<CharacterEntry>(characterKey)];
  },
  async save(character: CharacterEntry) {
    if (isAndroid) return AlphaNative.saveCharacter({character});
    if (!isId(character.id) || !character.name.trim() || character.name.length > 60) throw new Error('STORAGE');
    const custom = read<CharacterEntry>(characterKey);
    const index = custom.findIndex(item => item.id === character.id);
    const value = { ...character, name: character.name.trim(), builtin: false };
    if (index === -1) custom.push(value);
    else custom[index] = value;
    localStorage.setItem(characterKey, JSON.stringify(custom));
  },
  async remove(id: string) {
    if (isAndroid) return AlphaNative.deleteCharacter({id});
    if (!isId(id)) throw new Error('STORAGE');
    const root = `genshin-chat:json:characters/${id}/chats/`;
    if (Object.keys(localStorage).some(key => key.startsWith(root))) throw new Error('STORAGE');
    localStorage.setItem(characterKey, JSON.stringify(read<CharacterEntry>(characterKey).filter(item => item.id !== id)));
    localStorage.removeItem(memoryKey(id));
  },
  async memories(character: string): Promise<Memory[]> {
    return isAndroid ? (await AlphaNative.listMemories({character})).items : read(memoryKey(character));
  },
  async saveMemory(character: string, memory: Memory) {
    if (isAndroid) return AlphaNative.saveMemory({character, memory});
    if (!isId(memory.id) || !memory.text.trim() || !((await this.list()).some(item => item.id === character))) throw new Error('STORAGE');
    const name = memoryKey(character);
    const value = { ...memory, text: memory.text.trim() };
    localStorage.setItem(name, JSON.stringify([value, ...read<Memory>(name).filter(item => item.id !== memory.id)]));
  },
  async removeMemory(character: string, id: string) {
    if (isAndroid) return AlphaNative.deleteMemory({character, id});
    const name = memoryKey(character);
    localStorage.setItem(name, JSON.stringify(read<Memory>(name).filter(item => item.id !== id)));
  },
  async pickPhoto(id: string) { await AlphaNative.pickPhoto({id}); },
  async clearPhoto(id: string) { await AlphaNative.clearPhoto({id}); },
};
