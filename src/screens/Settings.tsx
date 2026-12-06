import type { Settings as SettingsData } from '../domain/models';
import { Icon } from '../components/Icon';
import { ProviderSettings } from './ProviderSettings';

export function Settings({ settings, save, editProfile }: { settings: SettingsData; save: (s: SettingsData) => Promise<void>; editProfile: () => void }) {
  return <>
    <div className="page-heading"><h1>Ajustes</h1></div>
    <div className="settings-layout">
      <ProviderSettings />
      <div>
        <section className="settings-card">
          <h2>Tu experiencia</h2>
          {(['compact','decorations'] as const).map(name => <div className="setting-row" key={name}>
            <span>{name === 'compact' ? 'Vista compacta' : 'Detalles del personaje'}</span>
            <button role="switch" className={`toggle ${settings[name] ? 'on' : ''}`} aria-checked={settings[name]}
              aria-label={name === 'compact' ? 'Vista compacta' : 'Detalles del personaje'}
              onClick={() => void save({ ...settings, [name]: !settings[name] })}><span /></button>
          </div>)}
          <button className="setting-action" onClick={editProfile}><Icon name="sun" /><span>Editar mis nombres</span><Icon name="more" /></button>
        </section>
        <div className="info-note"><strong>Datos locales</strong><p>Sin analítica, publicidad, cuentas ni sincronización. Las peticiones de IA se envían al proveedor elegido y pueden consumir cuota.</p></div>
      </div>
    </div>
  </>;
}
