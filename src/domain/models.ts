import type { CharacterId } from './characters';

export type Mode = 'personaje' | 'general';
export type AvatarName = 'flower' | 'leaf' | 'spark' | 'heart' | 'sun';
export type Profile = { schemaVersion: 1; name: string; chatName: string; avatar: AvatarName };
export type Settings = { schemaVersion: 1; compact: boolean; decorations: boolean };
export const defaultSettings: Settings = { schemaVersion: 1, compact: false, decorations: true };
export type ErrorCode = 'NO_KEY' | 'KEY_FORMAT' | 'INVALID_KEY' | 'PERMISSION_DENIED' | 'OFFLINE' | 'QUOTA' | 'MODEL_UNAVAILABLE' | 'TIMEOUT' | 'BLOCKED' | 'SERVICE' | 'UNSUPPORTED' | 'STORAGE' | 'BUSY'
  | 'REQUEST_INVALID' | 'HTTP_TIMEOUT' | 'SERVER_TIMEOUT' | 'SERVICE_INTERNAL' | 'SERVICE_UNAVAILABLE'
  | 'CONNECT_TIMEOUT' | 'WRITE_TIMEOUT' | 'READ_TIMEOUT' | 'DNS_ERROR' | 'TLS_ERROR' | 'NETWORK_ERROR'
  | 'JSON_INVALID' | 'EMPTY_RESPONSE' | 'RESPONSE_INVALID'
  | 'DIAGNOSTIC_ACTIVE' | 'DIAGNOSTIC_INACTIVE' | 'DIAGNOSTIC_LIMIT' | 'DIAGNOSTIC_ORDER' | 'DIAGNOSTIC_COOLDOWN' | 'DIAGNOSTIC_PREREQUISITE';
export type Source = { title: string; uri: string };
export type Message = {
  id: string;
  role: 'user' | 'model';
  text: string;
  createdAt: string;
  status: 'pending' | 'sent' | 'failed';
  error?: ErrorCode;
  sources?: Source[];
};
export type Conversation = {
  schemaVersion: 1;
  id: string;
  character: CharacterId;
  title: string;
  mode: Mode;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
};
export type ChatSummary = Omit<Conversation, 'schemaVersion' | 'messages'> & { count: number; preview: string };
export function summarize(chat: Conversation): ChatSummary {
  const { schemaVersion: _schema, messages, ...metadata } = chat;
  void _schema;
  return { ...metadata, count: messages.length, preview: messages.at(-1)?.text.slice(0, 120) ?? '' };
}
export const isId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
export const isCharacter = (id: unknown): id is CharacterId => ['varesa', 'yae', 'raiden'].includes(String(id));
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const date = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v));
export function parseProfile(raw: string): Profile {
  const p: unknown = JSON.parse(raw);
  if (!record(p) || p.schemaVersion !== 1 || typeof p.name !== 'string' || !p.name.trim() || p.name.length > 60 || typeof p.chatName !== 'string' || !p.chatName.trim() || p.chatName.length > 60 || !['flower','leaf','spark','heart','sun'].includes(String(p.avatar))) throw new Error('INVALID_PROFILE');
  return p as Profile;
}
export function parseSettings(raw: string): Settings {
  const s: unknown = JSON.parse(raw);
  if (!record(s) || s.schemaVersion !== 1 || typeof s.compact !== 'boolean' || typeof s.decorations !== 'boolean') throw new Error('INVALID_SETTINGS');
  return s as Settings;
}
export function parseChat(raw: string, character: CharacterId, id: string): Conversation {
  const c: unknown = JSON.parse(raw);
  if (!record(c) || c.schemaVersion !== 1 || c.character !== character || c.id !== id || !isId(id) || !['personaje','general'].includes(String(c.mode)) || typeof c.title !== 'string' || !c.title.trim() || c.title.length > 70 || !date(c.createdAt) || !date(c.updatedAt) || !Array.isArray(c.messages)) throw new Error('INVALID_CHAT');
  const ids = new Set();
  for (const m of c.messages) {
    if (!record(m) || typeof m.id !== 'string' || !isId(m.id) || ids.has(m.id) || !['user','model'].includes(String(m.role)) || typeof m.text !== 'string' || !m.text.trim() || !date(m.createdAt) || !['pending','sent','failed'].includes(String(m.status))) throw new Error('INVALID_MESSAGE');
    ids.add(m.id);
    if (m.sources !== undefined && (!Array.isArray(m.sources) || !m.sources.every(s => record(s) && typeof s.title === 'string' && typeof s.uri === 'string'))) throw new Error('INVALID_SOURCE');
    // Pending is persisted before the request. Never automatically resubmit after process death.
    if (m.role === 'user' && m.status === 'pending') { m.status = 'failed'; m.error = 'SERVICE'; }
  }
  return c as Conversation;
}
export function parseSummaries(raw: string): ChatSummary[] {
  const data: unknown = JSON.parse(raw);
  if (!record(data) || data.schemaVersion !== 1 || !Array.isArray(data.chats)) throw new Error('INVALID_INDEX');
  return data.chats.map((c: unknown) => {
    if (!record(c) || typeof c.id !== 'string' || !isId(c.id) || !isCharacter(c.character) || typeof c.title !== 'string' || !c.title.trim() || c.title.length > 70 || !['personaje','general'].includes(String(c.mode)) || !date(c.createdAt) || !date(c.updatedAt) || !Number.isInteger(c.count) || Number(c.count) < 0 || typeof c.preview !== 'string') throw new Error('INVALID_INDEX');
    return c as ChatSummary;
  });
}
