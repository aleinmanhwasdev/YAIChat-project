import type { Conversation, Profile } from '../domain/models';
import type { ProviderId } from '../domain/yaichat';
import { buildContext, systemInstruction } from './context';
import { AppError } from './errors';
import { Native, isAndroid } from './native';
import { AlphaNative, type Generation } from './alpha-native';
import { personas } from '../storage/personas';
import { yaiContext } from './yaichat-context';

export type GenerationOptions = { id: string; delta?: (text: string) => void; signal: AbortSignal };
export interface AiProvider {
  generate(chat: Conversation, profile: Profile, options?: GenerationOptions): Promise<Generation>;
}

// The original contract remains available to the V1 regression fixtures.
export class GeminiProvider implements AiProvider {
  async generate(chat: Conversation, profile: Profile) {
    if (!isAndroid) throw new AppError('UNSUPPORTED');
    return Native.generate({ requestId: chat.id, contents: buildContext(chat), systemInstruction: systemInstruction(chat, profile) });
  }
}

export class NativeProvider implements AiProvider {
  async generate(chat: Conversation, profile: Profile, options?: GenerationOptions): Promise<Generation> {
    if (!isAndroid) throw new AppError('UNSUPPORTED');
    const requestId = options?.id ?? crypto.randomUUID();
    const [entries, memories] = await Promise.all([personas.list(), personas.memories(chat.character)]);
    const character = entries.find(item => item.id === chat.character);
    if (!character) throw new AppError('STORAGE');
    const context = yaiContext(chat, profile, character, memories);
    const listener = options?.delta ? await AlphaNative.addListener('responseDelta', event => {
      if (event.requestId === requestId && !options.signal.aborted) options.delta?.(event.text);
    }) : undefined;
    const cancel = () => { void AlphaNative.cancel({requestId}).catch(() => undefined); };
    try {
      if (options?.signal.aborted) throw new AppError('CANCELLED');
      options?.signal.addEventListener('abort', cancel, {once: true});
      return await AlphaNative.generate({requestId, chatId: chat.id, ...context});
    } finally {
      options?.signal.removeEventListener('abort', cancel);
      await listener?.remove().catch(() => undefined);
    }
  }
}

export const provider: AiProvider = new NativeProvider();
export const credentials = {
  async status(provider: ProviderId) { return isAndroid && (await AlphaNative.keyStatus({provider})).present; },
  async save(provider: ProviderId, key: string) { if (!isAndroid) throw new AppError('UNSUPPORTED'); await AlphaNative.saveKey({provider, key}); },
  async remove(provider: ProviderId) { if (!isAndroid) throw new AppError('UNSUPPORTED'); await AlphaNative.deleteKey({provider}); },
  cache(provider: ProviderId) { return AlphaNative.getCatalog({provider}); },
  refresh(provider: ProviderId) { return AlphaNative.refreshCatalog({provider}); },
  choose(provider: ProviderId, model: string) { return AlphaNative.selectModel({provider, model}); },
};
