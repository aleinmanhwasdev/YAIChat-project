import type { AvatarName, Profile as ProfileData } from '../domain/models';
import { Icon } from '../components/Icon';
export function Profile({ profile, edit, save }: { profile: ProfileData; edit: () => void; save: (profile: ProfileData) => Promise<void> }) {
  return <><div className="page-heading"><span className="eyebrow">AQUÍ PUEDES SER TÚ</span><h1>Mi perfil</h1><p>Un pequeño espacio con tu nombre.</p></div>
    <section className="settings-card profile-card"><span className="profile-avatar-large"><Icon name={profile.avatar} size={40} /></span>
      <div className="avatar-options" aria-label="Elegir avatar">{(['flower','leaf','spark','heart','sun'] as AvatarName[]).map(icon => <button key={icon} className={`icon-button ${profile.avatar === icon ? 'selected' : ''}`} aria-label={`Avatar ${icon}`} aria-pressed={profile.avatar === icon} onClick={() => void save({ ...profile, avatar: icon })}><Icon name={icon} /></button>)}</div>
      <h2>{profile.name}</h2><p>Tu aventura, a tu manera.</p>
      <div className="profile-detail"><span>Nombre de perfil<small>Así te verás dentro de la aplicación.</small></span><strong>{profile.name}</strong></div>
      <div className="profile-detail"><span>Nombre para conversaciones<small>Así se dirigirán a ti los personajes.</small></span><strong>{profile.chatName}</strong></div>
      <button className="primary-button" onClick={edit}><Icon name="edit" size={18} />Editar mis nombres</button>
    </section><div className="info-note"><Icon name="heart" /><div><strong>Tu rincón no necesita una cuenta</strong><p>Sin correo, contraseñas ni perfiles públicos. Solo tú y tus historias.</p></div></div></>;
}
