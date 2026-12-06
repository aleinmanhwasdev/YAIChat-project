import type { ReactNode } from 'react';
import { characterImage, type Character } from '../domain/characters';
import { Icon } from '../components/Icon';
export function History({ character, count, create, children }: { character?: Character; count: number; create: () => void; children: ReactNode }) {
  return <>{character ? <section className="history-hero"><div><span className="eyebrow">{character.region} · TU ESPACIO CON</span><h1>{character.name}</h1>{character.quote && <p>«{character.quote}»</p>}<span className="mode-pill">Siempre hay una historia por empezar</span></div>{characterImage(character, true) && <img src={characterImage(character, true)} alt={character.name} />}<span className="history-motif" aria-hidden="true"><Icon name={character.motif} size={120} /></span></section> : <div className="page-heading"><span className="eyebrow">CADA HISTORIA TIENE SU LUGAR</span><h1>Mis conversaciones</h1><p>Pequeños momentos a los que siempre puedes volver.</p></div>}
    <div className="section-heading history-list-heading"><h2>{character ? 'Nuestras conversaciones' : 'Todas tus historias'} <span className="subtle-count">{count}</span></h2>{character && <button className="primary-button" onClick={create}><Icon name="plus" size={18} />Nueva conversación</button>}</div>
    {count ? children : <div className="empty-state"><span><Icon name="chat" size={35} /></span><h2>Todo empieza con un hola</h2><p>Aquí florecerán tus conversaciones.<br />¿Escribimos la primera historia?</p><button className="primary-button" onClick={create}><Icon name="plus" size={18} />{character ? 'Nueva conversación' : 'Elegir personaje'}</button></div>}
    <p className="footnote"><Icon name="shield" size={16} />Historial local, independiente para cada personaje.</p></>;
}
