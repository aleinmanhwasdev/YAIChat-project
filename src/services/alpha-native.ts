import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { CharacterEntry, Memory, ModelId, ProviderId } from '../domain/yaichat';
import type { ChatSummary, Conversation, Profile, Settings, Source } from '../domain/models';

export interface Catalog {
  items: ModelId[];
  fetchedAt: number;
  fresh: boolean;
  selectedProvider?: ProviderId;
  selectedModel?: string | null;
  remembered?: string | null;
}

type CharacterRef = { character: string };
type KeyRef = { provider: ProviderId };
type IdRef = { id: string };

export interface Generation {
  text: string;
  sources: Source[];
  truncated: boolean;
  provider?: ProviderId;
  model?: string;
}

export interface AlphaNativeBridge {
  initialize(): Promise<{ profile?: Profile; settings?: Settings; chats: ChatSummary[] }>;
  loadChat(args: CharacterRef & IdRef): Promise<Conversation>;
  saveChat(args: {chat: Conversation}): Promise<void>;
  deleteChat(args: CharacterRef & IdRef): Promise<void>;
  saveProfile(args: {value: Profile}): Promise<void>;
  saveSettings(args: {value: Settings}): Promise<void>;
  listCharacters(): Promise<{items: CharacterEntry[]}>;
  saveCharacter(args: {character: CharacterEntry}): Promise<void>;
  deleteCharacter(args: IdRef): Promise<void>;
  listMemories(args: CharacterRef): Promise<{items: Memory[]}>;
  saveMemory(args: CharacterRef & {memory: Memory}): Promise<void>;
  deleteMemory(args: CharacterRef & IdRef): Promise<void>;
  pickPhoto(args: IdRef): Promise<void>;
  clearPhoto(args: IdRef): Promise<void>;
  keyStatus(args: KeyRef): Promise<{present: boolean}>;
  saveKey(args: KeyRef & {key: string}): Promise<void>;
  deleteKey(args: KeyRef): Promise<void>;
  getCatalog(args: KeyRef): Promise<Catalog>;
  refreshCatalog(args: KeyRef): Promise<Catalog>;
  selectModel(args: KeyRef & {model: string}): Promise<void>;
  generate(args: {requestId: string; chatId: string; instructions: string;
    turns: {role: 'user' | 'assistant'; text: string}[]}): Promise<Generation>;
  cancel(args: {requestId: string}): Promise<void>;
  addListener(event: 'responseDelta', listener: (value: {requestId: string; text: string}) => void): Promise<PluginListenerHandle>;
}
export const AlphaNative = registerPlugin<AlphaNativeBridge>('YAIChat');
