import { characters, type Character } from './characters';

export const providerNames = {
  gemini: 'Google Gemini',
  grok: 'xAI Grok',
  openai: 'OpenAI GPT',
} as const;
export type ProviderId = keyof typeof providerNames;
export type ModelId = { id: string; label: string; inputLimit: number };
export type CharacterEntry = {
  id: string;
  name: string;
  personality: string;
  definition: string;
  builtin?: boolean;
  photo?: string;
  provider?: ProviderId;
  model?: string;
};
export type Memory = { id: string; text: string; updatedAt: string };

export function presentCharacter(entry: CharacterEntry): Character {
  const original = characters.find(character => character.id === entry.id);
  if (original) return original;
  return {
    id: entry.id, name: entry.name, custom: true,
    photo: entry.photo && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(entry.photo) ? entry.photo : undefined, subtitle: 'PERSONAJE PERSONALIZADO',
    description: entry.definition.slice(0, 100), region: 'Creación propia', motif: 'spark',
    color: '#E3E3F9', secondary: '#CCC6FA', background: '#FAF8FF', detail: '#836AAD', text: '#302544', quote: '',
  };
}
