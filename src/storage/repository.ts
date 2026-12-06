import { type CharacterId, characters } from '../domain/characters';
import { type ChatSummary, type Conversation, type Mode, type Profile, type Settings, defaultSettings, isId, parseChat, parseProfile, parseSettings, parseSummaries, summarize } from '../domain/models';
import { AppError } from '../services/errors';
import { files, type JsonFiles } from './files';
import { SQLiteRepository } from './sqlite';
import { personas } from './personas';
import { isAndroid } from '../services/native';
import { isCharacter } from '../domain/models';

export const directory = (c: CharacterId) => `characters/${c === 'yae' ? 'yae_miko' : c}/chats`;
export class Repository {
  private tail: Promise<unknown> = Promise.resolve();
  private summaries: ChatSummary[] = [];
  warnings: string[] = [];
  constructor(private files: JsonFiles, private all = async (): Promise<{id: string; name: string}[]> => characters) {}
  private serial<T>(op: () => Promise<T>): Promise<T> {
    const next = this.tail.then(op); this.tail = next.catch(() => undefined); return next;
  }
  async initialize() {
    this.warnings = [];
    let profile: Profile | null = null, settings = defaultSettings;
    try { const p = await this.files.read('profile.json'); if (p) profile = parseProfile(p); }
    catch { this.warnings.push('No se pudo leer el perfil. Puedes volver a configurarlo; el historial no se ha borrado.'); }
    try { const s = await this.files.read('settings.json'); if (s) settings = parseSettings(s); }
    catch { this.warnings.push('Los ajustes no se pudieron leer. Se usarán los valores iniciales.'); }
    let index: ChatSummary[] = [];
    try { const raw = await this.files.read('index.json'); if (raw) index = parseSummaries(raw); }
    catch { this.warnings.push('Se reconstruyó el listado a partir de los archivos de conversación disponibles.'); }
    const valid: ChatSummary[] = [];
    // Reconcile filenames without loading message histories. Read only orphaned/missing index entries.
    for (const character of await this.all()) {
      const names = await this.files.list(directory(character.id));
      for (const name of names) {
        const id = name.replace(/^chat_/, '').replace(/\.json$/, '');
        if (!isId(id) || name !== `chat_${id}.json`) continue;
        const cached = index.find(c => c.character === character.id && c.id === id);
        if (cached) valid.push(cached);
        else {
          try { const chat = await this.load(character.id, id); valid.push(summarize(chat)); }
          catch { this.warnings.push(`Un archivo de ${character.name} no se pudo leer. Se conserva sin sobrescribirlo.`); }
        }
      }
    }
    this.summaries = valid;
    return { profile, settings, chats: this.list(), warnings: [...this.warnings] };
  }
  list() { return [...this.summaries].sort((a,b) => b.updatedAt.localeCompare(a.updatedAt)); }
  private path(character: CharacterId, id: string) {
    if (!isId(id) || !isCharacter(character)) throw new AppError('STORAGE');
    return `${directory(character)}/chat_${id}.json`;
  }
  async load(character: CharacterId, id: string): Promise<Conversation> {
    try {
      const raw = await this.files.read(this.path(character, id));
      if (raw === null) throw new AppError('STORAGE');
      return parseChat(raw, character, id);
    } catch { throw new AppError('STORAGE'); }
  }
  private async writeChat(chat: Conversation) {
    await this.files.write(this.path(chat.character, chat.id), JSON.stringify(chat));
    this.summaries = [summarize(chat), ...this.summaries.filter(c => c.id !== chat.id)];
    // The authoritative chat was already committed. A stale derived index must not cause resends.
    try { await this.files.write('index.json', JSON.stringify({ schemaVersion: 1, chats: this.summaries })); }
    catch { this.warnings.push('El mensaje se guardó; el listado se actualizará al abrir la conversación.'); }
    return chat;
  }
  save(chat: Conversation) { return this.serial(() => this.writeChat(chat)); }
  create(character: CharacterId, mode: Mode) {
    const now = new Date().toISOString();
    return this.save({ schemaVersion: 1, id: crypto.randomUUID(), character, mode, title: mode === 'general' ? 'Una nueva idea' : 'Una nueva aventura', createdAt: now, updatedAt: now, messages: [] });
  }
  rename(character: CharacterId, id: string, title: string) {
    return this.serial(async () => {
      if (!title.trim() || title.trim().length > 70) throw new AppError('STORAGE');
      const c = await this.load(character, id);
      return this.writeChat({ ...c, title: title.trim(), updatedAt: new Date().toISOString() });
    });
  }
  remove(character: CharacterId, id: string) {
    return this.serial(async () => {
      await this.files.remove(this.path(character, id));
      this.summaries = this.summaries.filter(c => c.id !== id);
      await this.files.write('index.json', JSON.stringify({ schemaVersion: 1, chats: this.summaries }));
    });
  }
  saveProfile(profile: Profile) { return this.serial(() => this.files.write('profile.json', JSON.stringify(parseProfile(JSON.stringify(profile))))); }
  saveSettings(settings: Settings) { return this.serial(() => this.files.write('settings.json', JSON.stringify(parseSettings(JSON.stringify(settings))))); }
}
export const repository = isAndroid ? new SQLiteRepository() : new Repository(files, () => personas.list());
