import { isId, parseChat, defaultSettings, summarize } from '../domain/models';
import type { ChatSummary, Conversation, Profile, Settings, Mode } from '../domain/models';
import { AlphaNative } from '../services/alpha-native';
import { AppError } from '../services/errors';

export class SQLiteRepository {
  private summaries: ChatSummary[] = [];
  private tail: Promise<unknown> = Promise.resolve();

  private serial<T>(operation: () => Promise<T>) {
    const result = this.tail.then(operation);
    this.tail = result.catch(() => undefined);
    return result;
  }

  async initialize() {
    const {profile, settings, chats} = await AlphaNative.initialize();
    this.summaries = chats;
    return { profile: profile ?? null, settings: settings ?? defaultSettings, chats: this.list(), warnings: [] as string[] };
  }

  list() { return [...this.summaries].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)); }

  async load(character: string, id: string) {
    if (!isId(id)) throw new AppError('STORAGE');
    return parseChat(JSON.stringify(await AlphaNative.loadChat({character, id})), character, id);
  }

  private async write(chat: Conversation) {
    await AlphaNative.saveChat({chat});
    this.summaries = [summarize(chat), ...this.summaries.filter(other => other.id !== chat.id)];
    return chat;
  }

  save(chat: Conversation) { return this.serial(() => this.write(chat)); }

  create(character: string, mode: Mode) {
    const now = new Date().toISOString();
    return this.save({ schemaVersion: 1, id: crypto.randomUUID(), character, mode,
      title: mode === 'general' ? 'Una nueva idea' : 'Una nueva aventura', createdAt: now, updatedAt: now, messages: [] });
  }

  rename(character: string, id: string, title: string) {
    return this.serial(async () => {
      const before = await this.load(character, id);
      return this.write({...before, title: title.trim(), updatedAt: new Date().toISOString()});
    });
  }

  remove(character: string, id: string) {
    return this.serial(async () => {
      await AlphaNative.deleteChat({character, id});
      this.summaries = this.summaries.filter(chat => chat.id !== id);
    });
  }

  saveProfile(value: Profile) { return this.serial(() => AlphaNative.saveProfile({value})); }
  saveSettings(value: Settings) { return this.serial(() => AlphaNative.saveSettings({value})); }
}
