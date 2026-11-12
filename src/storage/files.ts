import { Native, isAndroid } from '../services/native';
import { AppError } from '../services/errors';

export interface JsonFiles {
  read(path: string): Promise<string | null>;
  write(path: string, data: string): Promise<void>;
  remove(path: string): Promise<void>;
  list(path: string): Promise<string[]>;
}
// Browser development stores only profile/settings/chat JSON, NEVER credentials.
export class BrowserFiles implements JsonFiles {
  private prefix = 'genshin-chat:json:';
  async read(path: string) { return localStorage.getItem(this.prefix + path); }
  async write(path: string, data: string) { try { localStorage.setItem(this.prefix + path, data); } catch { throw new AppError('STORAGE'); } }
  async remove(path: string) { localStorage.removeItem(this.prefix + path); }
  async list(path: string) {
    const prefix = this.prefix + path + '/';
    return Object.keys(localStorage).filter(k => k.startsWith(prefix) && !k.slice(prefix.length).includes('/')).map(k => k.slice(prefix.length));
  }
}
export class AndroidFiles implements JsonFiles {
  async read(path: string) { return (await Native.readFile({ path })).data; }
  async write(path: string, data: string) { await Native.writeFile({ path, data }); }
  async remove(path: string) { await Native.deleteFile({ path }); }
  async list(path: string) { return (await Native.listFiles({ path })).names; }
}
export const files: JsonFiles = isAndroid ? new AndroidFiles() : new BrowserFiles();
