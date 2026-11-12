import type { JsonFiles } from '../src/storage/files';
export class MemoryFiles implements JsonFiles {
  data = new Map<string,string>(); reads: string[] = []; failPath = '';
  async read(p: string) { this.reads.push(p); return this.data.get(p) ?? null; }
  async write(p: string, d: string) { if (p === this.failPath) throw new Error('disk full'); this.data.set(p,d); }
  async remove(p: string) { this.data.delete(p); }
  async list(p: string) { return [...this.data.keys()].filter(k => k.startsWith(p+'/')).map(k => k.slice(p.length+1)); }
}
