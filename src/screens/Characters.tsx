import { useEffect, useState } from 'react';
import type { CharacterEntry, Memory, ProviderId } from '../domain/yaichat';
import { providerNames } from '../domain/yaichat';
import type { Catalog } from '../services/alpha-native';
import { credentials } from '../services/provider';
import { personas } from '../storage/personas';
import { isAndroid } from '../services/native';
import { explain } from '../services/errors';

const blank = { id: '', name: '', personality: '', definition: '' };

export function Characters({entries, reload}: {entries: CharacterEntry[]; reload: () => Promise<void>}) {
  const [selected, setSelected] = useState('');
  const entry = entries.find(item => item.id === selected);
  return <>
    <div className="page-heading"><h1>Personajes</h1></div>
    <section className="settings-card">
      <label className="field-label" htmlFor="character-editor">Personaje</label>
      <select id="character-editor" value={selected} onChange={event => setSelected(event.target.value)}>
        <option value="">Nuevo personaje</option>
        {entries.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <CharacterEditor key={selected} entry={entry} saved={async id => { await reload(); setSelected(id); }} />
    </section>
    {!!entry && <Memories key={entry.id} character={entry.id} />}
  </>;
}

function CharacterEditor({entry, saved}: {entry?: CharacterEntry; saved: (id: string) => Promise<void>}) {
  const [value, setValue] = useState<CharacterEntry>(entry ?? blank);
  const [catalog, setCatalog] = useState<Catalog>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  useEffect(() => {
    if (!isAndroid || !value.provider) return;
    const id = value.provider;
    let active = true;
    void credentials.cache(id).then(result => { if (active) setCatalog(result); })
      .catch(exception => { if (active) setError(explain(exception)); });
    return () => { active = false; };
  }, [value.provider]);

  async function act(operation: () => Promise<void>) {
    setError('');
    setBusy(true);
    try { await operation(); }
    catch (exception) { setError(explain(exception)); }
    finally { setBusy(false); }
  }

  function save() {
    void act(async () => {
      const id = value.id || crypto.randomUUID();
      await personas.save({...value, id});
      await saved(id);
    });
  }

  if (entry?.builtin) return <p>Personaje original. Puedes gestionar sus recuerdos en esta pantalla.</p>;
  const existingChoice = !!entry?.model && value.provider === entry.provider && value.model === entry.model;
  return <>
    <form className="foundation-form" onSubmit={event => { event.preventDefault(); save(); }}>
      <label htmlFor="character-name">Nombre</label>
      <input id="character-name" value={value.name} maxLength={60} required onChange={event => setValue({...value, name: event.target.value})}/>
      <label htmlFor="character-personality">Personalidad</label>
      <textarea id="character-personality" rows={4} value={value.personality} maxLength={4000}
        onChange={event => setValue({...value, personality: event.target.value})}/>
      <label htmlFor="character-definition">Definición</label>
      <textarea id="character-definition" rows={5} value={value.definition} maxLength={8000}
        onChange={event => setValue({...value, definition: event.target.value})}/>
      {isAndroid && <>
        <label htmlFor="character-provider">Proveedor preferido</label>
        <select id="character-provider" value={value.provider ?? ''} onChange={event => {
          setCatalog(undefined);
          setValue({...value, provider: (event.target.value || undefined) as ProviderId | undefined, model: undefined});
        }}>
          <option value="">Usar la elección de Ajustes</option>
          {Object.entries(providerNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        {!!value.provider && <>
          <label htmlFor="character-model">Modelo preferido</label>
          <select id="character-model" value={value.model ?? ''} required onChange={event => setValue({...value, model: event.target.value})}>
            <option value="">Elige un modelo del catálogo</option>
            {existingChoice && !catalog?.items.some(item => item.id === value.model) && <option value={value.model}>{value.model}</option>}
            {catalog?.fresh && catalog.items.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
          {!catalog?.fresh && <p>Para elegir un modelo nuevo, actualiza el catálogo del proveedor en Ajustes.</p>}
        </>}
      </>}
      <button className="primary-button" disabled={busy || !value.name.trim() || (!!value.provider && !value.model)}>Guardar personaje</button>
    </form>
    {!!entry && <div className="key-actions">
      {entry.photo && <img className="character-editor-photo" src={entry.photo} alt={`Foto de ${entry.name}`} />}
      {isAndroid && <button className="secondary-button" disabled={busy} onClick={() =>
        void act(async () => { await personas.pickPhoto(entry.id); await saved(entry.id); })}>Importar fotografía</button>}
      {isAndroid && entry.photo && <button className="text-button" disabled={busy} onClick={() =>
        void act(async () => { await personas.clearPhoto(entry.id); await saved(entry.id); })}>Quitar fotografía</button>}
      {!confirmRemove && <button className="danger-button" disabled={busy} onClick={() => setConfirmRemove(true)}>Eliminar personaje</button>}
      {confirmRemove && <>
        <p>Se eliminarán su foto y recuerdos. El personaje debe estar sin conversaciones.</p>
        <button className="secondary-button" onClick={() => setConfirmRemove(false)}>Conservar personaje</button>
        <button className="danger-button" disabled={busy} onClick={() => void act(async () => {
          await personas.remove(entry.id);
          await saved('');
        })}>Confirmar eliminación</button>
      </>}
    </div>}
    {error && <p className="status-message error" role="alert">{error}</p>}
  </>;
}

function Memories({character}: {character: string}) {
  const [items, setItems] = useState<Memory[]>([]);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let active = true;
    void personas.memories(character).then(result => { if (active) setItems(result); })
      .catch(exception => { if (active) setError(explain(exception)); }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [character]);
  async function act(operation: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await operation();
      setItems(await personas.memories(character));
      setText('');
      setEditing('');
    } catch (exception) { setError(explain(exception)); }
    finally { setBusy(false); }
  }
  return <section className="settings-card character-memories">
    <h2>Recuerdos de este personaje</h2>
    <ul>{items.map(item => <li key={item.id}>
      <p>{item.text}</p>
      <button className="text-button" disabled={busy} onClick={() => { setText(item.text); setEditing(item.id); }}>Editar recuerdo</button>
      <button className="text-button danger-text" disabled={busy} onClick={() => void act(() =>
        personas.removeMemory(character, item.id))}>Eliminar recuerdo</button>
    </li>)}</ul>
    <form className="foundation-form" onSubmit={event => {
      event.preventDefault();
      void act(() => personas.saveMemory(character, {id: editing || crypto.randomUUID(), text, updatedAt: new Date().toISOString()}));
    }}>
      <label htmlFor="memory-text">Recuerdo</label>
      <textarea id="memory-text" rows={3} value={text} maxLength={1200} required onChange={event => setText(event.target.value)} />
      <button className="primary-button" disabled={busy || !text.trim()}>{editing ? 'Guardar cambios' : 'Añadir recuerdo'}</button>
      {!!editing && <button type="button" className="text-button" onClick={() => { setEditing(''); setText(''); }}>Cancelar edición</button>}
    </form>
    {error && <p className="status-message error" role="alert">{error}</p>}
  </section>;
}
