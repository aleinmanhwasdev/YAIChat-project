import { useState } from 'react';
import type { ChatSummary } from '../domain/models';
import type { Character } from '../domain/characters';
import { Avatar } from './Brand';
import { Icon } from './Icon';
export function ConversationList({ chats, characters, open, rename, remove }: { chats: ChatSummary[]; characters: Character[]; open: (c: ChatSummary) => void; rename: (c: ChatSummary) => void; remove: (c: ChatSummary) => void }) {
  const [menu, setMenu] = useState<string | null>(null);
  return <div className="conversation-list">{chats.map(chat => {
    const character = characters.find(item => item.id === chat.character);
    if (!character) return null;
    return <div className="conversation-row" key={chat.id}>
    <button className="conversation-open" onClick={() => open(chat)}>
      <Avatar character={character} />
      <span className="conversation-info"><strong>{chat.title}</strong><span>{chat.preview || 'Empieza una nueva historia'}</span></span>
      <span className="conversation-date">{new Date(chat.updatedAt).toLocaleDateString('es', { day: 'numeric', month: 'short' })}<span><Icon name={chat.mode === 'general' ? 'book' : 'mask'} size={15} />{chat.mode === 'general' ? 'General' : 'Personaje'}</span></span>
    </button>
    <div className="row-actions"><button className="icon-button" aria-label={`Opciones de ${chat.title}`} aria-expanded={menu === chat.id} onClick={() => setMenu(menu === chat.id ? null : chat.id)}><Icon name="more" /></button>
      {menu === chat.id && <><button className="menu-dismiss" aria-label="Cerrar menú" onClick={() => setMenu(null)} /><div className="context-menu"><button onClick={() => { setMenu(null); rename(chat); }}><Icon name="edit" size={18} />Renombrar</button><button className="danger-text" onClick={() => { setMenu(null); remove(chat); }}><Icon name="trash" size={18} />Eliminar</button></div></>}
    </div>
  </div>; })}</div>;
}
