import { useEffect, useRef, useState } from 'react';
import type { Character } from '../domain/characters';
import type { Conversation, ErrorCode } from '../domain/models';
import { Icon } from '../components/Icon';
import { Avatar } from '../components/Brand';
import { Markdown, safeUrl } from '../components/Markdown';
import { AppError, explain } from '../services/errors';
import { INPUT_LIMIT } from '../services/context';
export function Chat({ chat, character, busy, send, back, settings, draft, cancel }: { chat: Conversation; character: Character; busy: boolean; draft: string; cancel?: () => void; send: (text: string, retry?: boolean) => Promise<void>; back: () => void; settings: () => void }) {
  const [input, setInput] = useState('');
  const log = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null), textarea = useRef<HTMLTextAreaElement>(null), nearBottom = useRef(true);
  const last = chat.messages.at(-1), failed = last?.role === 'user' && last.status === 'failed';
  useEffect(() => { if (nearBottom.current) end.current?.scrollIntoView({ behavior: 'instant', block: 'end' }); }, [chat.messages.length, busy, last?.status, draft]);
  useEffect(() => { const el = textarea.current; if (el) { el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 160)}px`; } }, [input]);
  function submit() {
    if (!input.trim() || busy || last?.role === 'user') return;
    const value = input; nearBottom.current = true; setInput('');
    void send(value).catch(() => setInput(value));
  }
  return <><div className="chat-header"><button className="icon-button" onClick={back} aria-label="Volver a conversaciones"><Icon name="back" /></button><Avatar character={character} /><div className="chat-heading"><h2>{character.name}</h2><span>{chat.title}</span></div><span className="mode-pill"><Icon name={chat.mode === 'general' ? 'book' : 'mask'} size={16} />Modo {chat.mode === 'general' ? 'General' : 'Personaje'}</span></div>
    <div className="chat-messages" ref={log} role="log" aria-label="Mensajes de la conversación" aria-live="polite" onScroll={() => { const el = log.current; if (el) nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120; }}>
      <div className="chat-start"><Icon name={character.motif} size={28} /><span>Un pequeño momento con {character.name}</span><small>{chat.messages.length ? 'El historial se guarda en este dispositivo' : 'Una historia nueva, sin mensajes anteriores'}</small></div>
      {chat.messages.map(message => <div className={`message-row ${message.role === 'model' ? 'character' : 'user'}`} key={message.id}>
        {message.role === 'model' && <Avatar character={character} size="small" />}<div className="message-wrap">{message.role === 'model' && <span className="message-author">{character.name}</span>}
          <div className="message-bubble">{message.role === 'model' ? <Markdown text={message.text} /> : message.text}</div>
          {!!message.sources?.length && <ul className="source-list" aria-label="Fuentes">{message.sources.filter(s => safeUrl(s.uri)).map((source, i) => <li key={i}><a href={safeUrl(source.uri)} target="_blank" rel="noopener noreferrer">{source.title || new URL(source.uri).hostname}</a></li>)}</ul>}
          <span className="message-time">{new Date(message.createdAt).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}{message.role === 'user' && <span>{message.status === 'failed' ? 'Pendiente de respuesta' : message.status === 'pending' ? 'Enviando…' : 'Enviado'}</span>}</span>
        </div></div>)}
      {busy && draft && <div className="message-row character"><Avatar character={character} size="small" /><div className="message-bubble"><Markdown text={draft} /></div></div>}
      {busy && !draft && <div className="message-row character"><Avatar character={character} size="small" /><div className="typing" role="status" aria-label={`${character.name} está escribiendo`}><i /><i /><i /></div></div>}
      {failed && !busy && <div className="status-message error" role="alert"><div><p>{explain(new AppError((last.error ?? 'SERVICE') as ErrorCode))}</p><div className="key-actions"><button className="secondary-button" onClick={() => { nearBottom.current = true; void send('', true).catch(() => undefined); }}>Reintentar sin duplicar</button><button className="text-button" onClick={settings}>Ir a Ajustes</button></div></div></div>}
      <div ref={end} />
    </div>
    <div className="chat-composer"><form onSubmit={e => { e.preventDefault(); submit(); }}><textarea ref={textarea} aria-label={`Mensaje para ${character.name}`} placeholder={`Escribe algo a ${character.name}…`} value={input} rows={1} maxLength={INPUT_LIMIT} disabled={busy || last?.role === 'user'} onChange={e => setInput(e.target.value)} onFocus={() => { if (nearBottom.current) setTimeout(() => end.current?.scrollIntoView({ block: 'end' }), 250); }} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(pointer: fine)').matches) { e.preventDefault(); submit(); } }} /><button className="send-button" disabled={!input.trim() || busy || last?.role === 'user'} aria-label="Enviar mensaje"><Icon name="send" size={22} /></button></form>
      {cancel && <button type="button" className="text-button" onClick={cancel}>Detener respuesta</button>}
      <p><Icon name="shield" size={15} />El proveedor elegido recibe este mensaje y el contexto pertinente.</p>{input.length > INPUT_LIMIT - 500 && <small>{input.length}/{INPUT_LIMIT} caracteres</small>}
    </div></>;
}
