import { useState } from 'react';
import type { Profile } from '../domain/models';
import { Brand } from '../components/Brand';
import { Icon } from '../components/Icon';
export function Onboarding({ profile, save }: { profile: Profile | null; save: (profile: Profile) => Promise<void> }) {
  const [name, setName] = useState(profile?.name ?? ''), [chatName, setChatName] = useState(profile?.chatName ?? ''), [busy, setBusy] = useState(false);
  return <><Brand /><h2 id="modal-title">{profile ? 'Tu espacio, tus nombres' : 'Bienvenido a tu pequeño rincón'}</h2><p>Un nombre para tu perfil y otro para tus aventuras.</p>
    <form onSubmit={e => { e.preventDefault(); if (!name.trim() || !chatName.trim() || busy) return; setBusy(true); void save({ schemaVersion: 1, name: name.trim(), chatName: chatName.trim(), avatar: profile?.avatar ?? 'flower' }).finally(() => setBusy(false)); }}>
      <label className="field-label" htmlFor="profile-name">Nombre de perfil</label><input id="profile-name" maxLength={60} autoComplete="off" required value={name} onChange={e => setName(e.target.value)} placeholder="¿Cómo quieres aparecer aquí?" />
      <label className="field-label" htmlFor="chat-name">Nombre para conversaciones</label><input id="chat-name" maxLength={60} autoComplete="off" required value={chatName} onChange={e => setChatName(e.target.value)} placeholder="¿Cómo te llamarán los personajes?" />
      <p className="modal-footnote"><Icon name="shield" size={16} />Se guardan en este dispositivo. Puedes cambiarlos después.</p>
      <button className="primary-button full-width" disabled={busy || !name.trim() || !chatName.trim()}>{busy ? 'Guardando…' : profile ? 'Guardar nombres' : 'Comenzar aventura'}<Icon name="arrow" size={18} /></button>
    </form></>;
}
