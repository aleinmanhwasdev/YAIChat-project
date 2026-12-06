import type { Conversation, Profile } from '../domain/models';
import type { Repository } from '../storage/repository';
import type { AiProvider } from './provider';
import { AppError, errorCode } from './errors';
import { INPUT_LIMIT } from './context';
export class ChatService {
  private busy = new Map<string, AbortController>();
  constructor(private repository: Pick<Repository, 'save'>, private provider: AiProvider) {}
  isBusy(id: string) { return this.busy.has(id); }
  cancel(id: string) { this.busy.get(id)?.abort(); }
  async send(chat: Conversation, profile: Profile, text: string, update: (chat: Conversation) => void, retry = false, delta?: (text: string) => void) {
    if (this.busy.has(chat.id)) throw new AppError('BUSY');
    if (!retry && (!text.trim() || text.trim().length > INPUT_LIMIT)) return;
    const controller = new AbortController();
    this.busy.set(chat.id, controller);
    const next = structuredClone(chat);
    try {
      if (retry) {
        const last = next.messages.at(-1);
        if (!last || last.role !== 'user' || last.status !== 'failed') return;
        last.status = 'pending'; delete last.error;
      } else {
        if (next.messages.at(-1)?.role === 'user') throw new AppError('BUSY');
        next.messages.push({ id: crypto.randomUUID(), role: 'user', text: text.trim(), createdAt: new Date().toISOString(), status: 'pending' });
      }
      next.updatedAt = new Date().toISOString();
      try { await this.repository.save(next); } catch { throw new AppError('STORAGE'); }
      update(structuredClone(next));
      let response;
      try { response = await this.provider.generate(next, profile, { id: crypto.randomUUID(), delta, signal: controller.signal }); }
      catch (error) {
        next.messages.at(-1)!.status = 'failed'; next.messages.at(-1)!.error = errorCode(error);
        try { await this.repository.save(next); }
        catch { update(next); throw new AppError('STORAGE'); }
        update(next); return;
      }
      next.messages.at(-1)!.status = 'sent';
      next.messages.push({ id: crypto.randomUUID(), role: 'model', text: response.text, sources: response.sources, createdAt: new Date().toISOString(), status: 'sent', provider: response.provider, model: response.model });
      if (response.truncated) next.messages.at(-1)!.text += '\n\n_Respuesta interrumpida por el límite de salida del modelo._';
      next.updatedAt = new Date().toISOString();
      // Keep the received answer visible even if the final disk write fails. Do not send again.
      try { await this.repository.save(next); }
      catch { update(next); throw new AppError('STORAGE'); }
      update(next);
    } finally { this.busy.delete(chat.id); }
  }
}
