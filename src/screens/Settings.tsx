import { useEffect, useState } from 'react';
import type { Settings as SettingsData } from '../domain/models';
import { GeminiDiagnostics } from '../components/GeminiDiagnostics';
import { Icon } from '../components/Icon';
import { credentials } from '../services/provider';
import { explain } from '../services/errors';
import { isAndroid } from '../services/native';
export function Settings({ settings, save, editProfile }: { settings: SettingsData; save: (s: SettingsData) => Promise<void>; editProfile: () => void }) {
  const [key, setKey] = useState(''), [visible, setVisible] = useState(false), [present, setPresent] = useState(false), [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [failed, setFailed] = useState(false);
  const [storeFailed, setStoreFailed] = useState(false);
  const [diagnosticsActive, setDiagnosticsActive] = useState(false);
  useEffect(() => { void credentials.status().then(setPresent).catch(() => { setStoreFailed(true); setNotice('No se pudo acceder al almacén seguro. Puedes restablecer la clave local sin borrar tus conversaciones.'); setFailed(true); }); }, []);
  async function action(op: () => Promise<void>, success: string) {
    if (busy) return; setBusy(true); setNotice('');
    try {
      await op();
      try { setPresent(await credentials.status()); setStoreFailed(false); }
      catch (error) { setStoreFailed(true); throw error; }
      setNotice(success); setFailed(false);
    }
    catch (error) { setNotice(explain(error)); setFailed(true); }
    finally { setBusy(false); setKey(''); setVisible(false); }
  }
  return <><div className="page-heading"><span className="eyebrow">A TU MANERA</span><h1>Ajustes</h1><p>Los pequeños detalles que hacen tuyo este rincón.</p></div>
    <div className="settings-layout"><section className="settings-card"><div className="settings-title"><Icon name="spark" /><h2>Inteligencia artificial</h2></div>
      <p>Gemini procesa los mensajes que envías y su contexto reciente. El historial completo permanece en tu dispositivo. Revisa las condiciones y cuotas de tu proyecto en Google AI Studio: una API no tiene las mismas condiciones que la app gratuita de Gemini. Puede haber costes si tienes facturación habilitada.</p>
      {!isAndroid && <div className="info-note"><p>Vista de desarrollo web: no permite introducir, guardar ni utilizar claves. Configura la conexión en el APK Android.</p></div>}
      <p className="key-state" role="status">{storeFailed ? 'No se pudo leer el estado de la clave guardada.' : present ? 'Clave guardada en el almacén seguro de Android.' : 'No hay una API Key guardada.'}</p>
      <label className="field-label" htmlFor="apikey">API Key de Gemini</label><div className="password-field"><input id="apikey" type={visible ? 'text' : 'password'} disabled={!isAndroid || busy} value={key} onChange={e => setKey(e.target.value)} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} maxLength={8192} placeholder={present ? 'Introduce una nueva clave para actualizarla' : 'Introduce tu clave personal'} /><button className="icon-button" disabled={!isAndroid || busy} aria-label={visible ? 'Ocultar clave' : 'Mostrar clave'} aria-pressed={visible} onClick={() => setVisible(!visible)}><Icon name="eye" /></button></div>
      <small>La clave se cifra con Android Keystore y no se vuelve a mostrar una vez guardada. No se incluye en historiales ni copias de seguridad.</small>
      <div className="key-actions"><button className="primary-button" disabled={!isAndroid || busy || !key.trim()} onClick={() => void action(() => credentials.save(key), 'Clave guardada. Puedes comprobar la conexión.')}><Icon name="shield" size={18} />{present ? 'Actualizar clave' : 'Guardar clave'}</button>
        <button className="secondary-button" disabled={!isAndroid || busy || (!present && !storeFailed)} onClick={() => void action(credentials.remove, 'Clave eliminada. El historial se conserva.')}><Icon name="trash" size={18} />{storeFailed ? 'Restablecer clave local' : 'Eliminar clave'}</button></div>
      <small>Eliminar la clave local conserva tus conversaciones, pero no la revoca en Google. Una solicitud ya iniciada podría seguir utilizándola; para revocarla, utiliza los ajustes de tu proyecto en Google.</small>
      <button className="secondary-button connection-button" disabled={!isAndroid || busy || !present || storeFailed || diagnosticsActive} onClick={() => void action(credentials.check, 'Metadatos del modelo consultados por GET. La generación POST y la cuota disponible todavía no están comprobadas.')} >{busy ? 'Procesando…' : 'Comprobar conexión'}</button>
      <small>Esta comprobación GET consulta el modelo sin generar texto y no demuestra que una generación POST funcione. No cambia de modelo ni activa facturación.</small>
      {notice && <div role={failed ? 'alert' : 'status'} className={`status-message ${failed ? 'error' : 'success'}`}>{notice}</div>}
      <GeminiDiagnostics ready={present && !storeFailed && !busy} onActive={setDiagnosticsActive} />
    </section><div><section className="settings-card"><div className="settings-title"><Icon name="sun" /><h2>Tu experiencia</h2></div>
      {(['compact','decorations'] as const).map(name => <div className="setting-row" key={name}><span>{name === 'compact' ? 'Vista compacta' : 'Detalles del personaje'}<small>{name === 'compact' ? 'Menos espacio entre mensajes, mismo texto legible' : 'Motivos de vaquitas, sakura y Electro'}</small></span><button role="switch" className={`toggle ${settings[name] ? 'on' : ''}`} aria-checked={settings[name]} aria-label={name === 'compact' ? 'Vista compacta' : 'Detalles del personaje'} onClick={() => void save({ ...settings, [name]: !settings[name] })}><span /></button></div>)}
      <button className="setting-action" onClick={editProfile}><Icon name="user" /><span>Editar mis nombres<small>Perfil y nombre para conversaciones</small></span><Icon name="arrow" size={18} /></button></section>
      <section className="settings-card"><div className="settings-title"><Icon name="book" /><h2>Búsqueda web</h2></div><p>No está activada en esta versión. No se ha podido verificar el nivel gratuito, la compatibilidad y las obligaciones de presentación de Google Search Grounding para el modelo actual. No se enviarán herramientas de búsqueda ni se simularán fuentes.</p></section>
      <div className="info-note"><Icon name="shield" /><div><strong>Tu espacio es personal</strong><p>Sin analítica, publicidad, cuentas ni sincronización. Google recibe solo las solicitudes que tú envías. Los dispositivos con root, un sistema comprometido o la depuración pueden exponer datos. Proyecto de fans no oficial, sin afiliación a HoYoverse.</p></div></div>
    </div></div></>;
}
