import type { Conversation, Profile, Source } from '../domain/models';
import { buildContext, systemInstruction } from './context';
import { AppError } from './errors';
import { Native, isAndroid } from './native';
export interface AiProvider {
  generate(chat: Conversation, profile: Profile): Promise<{ text: string; sources: Source[]; truncated: boolean }>;
}
export class GeminiProvider implements AiProvider {
  async generate(chat: Conversation, profile: Profile) {
    if (!isAndroid) throw new AppError('UNSUPPORTED');
    return Native.generate({ requestId: chat.id, contents: buildContext(chat), systemInstruction: systemInstruction(chat, profile) });
  }
}
export const provider: AiProvider = new GeminiProvider();
export const credentials = {
  async status() { return isAndroid ? (await Native.keyStatus()).present : false; },
  async save(key: string) { if (!isAndroid) throw new AppError('UNSUPPORTED'); await Native.saveKey({ key }); },
  async remove() { if (!isAndroid) throw new AppError('UNSUPPORTED'); await Native.deleteKey(); },
  async check() { if (!isAndroid) throw new AppError('UNSUPPORTED'); await Native.checkConnection(); },
};
