import { useEffect, useState } from 'react';
import { providerNames, type ProviderId } from '../domain/yaichat';
import { credentials } from '../services/provider';
import type { Catalog } from '../services/alpha-native';
import { isAndroid } from '../services/native';
import { explain } from '../services/errors';

export function ProviderSettings() {
  const [provider, setProvider] = useState<ProviderId>('gemini');
  const [ready, setReady] = useState(!isAndroid);
  useEffect(() => {
    if (!isAndroid) return;
    let active = true;
    void credentials.cache('gemini').then(value => {
      if (active && value.selectedProvider) setProvider(value.selectedProvider);
    }).catch(() => undefined).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);
  return <section className="settings-card">
    <h2>Proveedor y modelo</h2>
    <p>YAIChat (Your AI Chat) guarda las conversaciones en este dispositivo. El proveedor elegido procesa el mensaje y el contexto pertinente.</p>
    <label className="field-label" htmlFor="ai-provider">Proveedor</label>
    <select id="ai-provider" disabled={!ready} value={provider} onChange={event => setProvider(event.target.value as ProviderId)}>
      {Object.entries(providerNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </select>
    {ready && <ProviderForm key={provider} provider={provider} />}
  </section>;
}

function ProviderForm({provider}: {provider: ProviderId}) {
  const [key, setKey] = useState('');
  const [present, setPresent] = useState(false);
  const [broken, setBroken] = useState(false);
  const [busy, setBusy] = useState(isAndroid);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState(false);
  const [catalog, setCatalog] = useState<Catalog>();
  const [model, setModel] = useState('');
  const name = provider === 'gemini' ? 'Gemini' : providerNames[provider];

  useEffect(() => {
    if (!isAndroid) return;
    let active = true;
    async function load() {
      let initial: Catalog | undefined;
      try {
        initial = await credentials.cache(provider);
        if (!active) return;
        setCatalog(initial);
        setModel(initial.remembered ?? '');
        let stored: boolean;
        try { stored = await credentials.status(provider); }
        catch {
          if (active) {
            setBroken(true);
            setNotice('No se pudo leer el almacén seguro. Restablece la clave local para continuar.');
            setError(true);
          }
          return;
        }
        if (!active) return;
        setPresent(stored);
        if (stored && !initial.fresh) {
          const result = await credentials.refresh(provider);
          if (active) setCatalog({...initial, ...result});
        }
      } catch (exception) {
        if (active) {
          setNotice(explain(exception));
          setError(true);
        }
      } finally { if (active) setBusy(false); }
    }
    void load();
    return () => { active = false; };
  }, [provider]);

  async function action(operation: () => Promise<void>, success: string) {
    setBusy(true);
    setNotice('');
    try {
      await operation();
      const latest = await credentials.cache(provider);
      setCatalog(latest);
      setModel(latest.remembered ?? '');
      setPresent(await credentials.status(provider));
      setBroken(false);
      setError(false);
      setNotice(success);
    } catch (exception) {
      setError(true);
      setNotice(explain(exception));
      try { setCatalog(await credentials.cache(provider)); } catch { /* Keep last known catalog. */ }
    } finally { setKey(''); setBusy(false); }
  }

  const available = !!catalog?.fresh && catalog.items.some(entry => entry.id === model);
  const activeForProvider = catalog?.selectedProvider === provider && !!catalog.selectedModel;
  return <>
    {!isAndroid && <p className="info-note">La vista web permite probar la interfaz. Las claves y la conexión real están disponibles en Android.</p>}
    <p className="key-state" role="status">{broken ? 'No se pudo leer el estado de la clave guardada.' : present ? 'Clave guardada en el almacén seguro de Android.' : 'No hay una API Key guardada.'}</p>
    <label className="field-label" htmlFor="apikey">API Key de {name}</label>
    <input id="apikey" type="password" disabled={!isAndroid || busy} value={key} onChange={event => setKey(event.target.value)}
      autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} maxLength={512} />
    <div className="key-actions">
      <button className="primary-button" disabled={!isAndroid || busy || !key.trim()} onClick={() =>
        void action(() => credentials.save(provider, key.trim()), 'Clave guardada. Puedes comprobar la conexión.')}>
        {present ? 'Actualizar clave' : 'Guardar clave'}
      </button>
      <button className="secondary-button" disabled={!isAndroid || busy || (!present && !broken)} onClick={() =>
        void action(() => credentials.remove(provider), 'Clave eliminada. El historial se conserva.')}>
        {broken ? 'Restablecer clave local' : 'Eliminar clave'}
      </button>
    </div>
    <small>Eliminar la clave local conserva tus conversaciones, pero no la revoca en {provider === 'gemini' ? 'Google' : name}.</small>
    <div className="key-actions">
      <button className="secondary-button" disabled={!isAndroid || busy || !present || broken} onClick={() =>
        void action(async () => { await credentials.refresh(provider); }, 'Catálogo consultado con la clave. La generación y la cuota siguen sin verificarse.')}>Comprobar conexión</button>
      <button className="text-button" disabled={!isAndroid || busy || !present || broken} onClick={() =>
        void action(async () => { await credentials.refresh(provider); }, 'Catálogo actualizado.')}>Actualizar modelos</button>
    </div>
    <label className="field-label" htmlFor="ai-model">Modelo de conversación</label>
    <select id="ai-model" value={model} disabled={!isAndroid || busy || broken || !present || !catalog?.fresh} onChange={event => setModel(event.target.value)}>
      <option value="">Elige un modelo</option>
      {!!model && !catalog?.items.some(entry => entry.id === model) && <option value={model}>{model} · no disponible</option>}
      {catalog?.items.map(entry => <option key={entry.id} value={entry.id}>{entry.label} · {entry.id}</option>)}
    </select>
    {activeForProvider && <small>Modelo activo: {catalog.selectedModel}</small>}
    {!!catalog?.fetchedAt && !catalog.fresh && <p className="info-note">Catálogo desactualizado. Actualízalo antes de seleccionar un modelo.</p>}
    {catalog?.fresh && !catalog.items.length && <p>No hay modelos de conversación compatibles para esta clave.</p>}
    <button className="primary-button" disabled={!isAndroid || busy || !present || broken || !available} onClick={() =>
      void action(() => credentials.choose(provider, model), 'Modelo activo actualizado. Las conversaciones se conservan.')}>Usar este modelo</button>
    <p>El catálogo solo consulta metadatos. Cambiar de destino puede enviar al nuevo proveedor el contexto pertinente de conversaciones ya existentes. Puedes abrir una conversación nueva.</p>
    {notice && <div role={error ? 'alert' : 'status'} className={`status-message ${error ? 'error' : 'success'}`}>{notice}</div>}
  </>;
}
