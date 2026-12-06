import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { App as AndroidApp } from '@capacitor/app';
import { characters as initialCharacters } from './domain/characters';
import { presentCharacter, type CharacterEntry } from './domain/yaichat';
import { personas } from './storage/personas';
import { Characters } from './screens/Characters';
import { initialRoute, type Route } from './domain/navigation';
import { type ChatSummary, type Conversation, type Mode, type Profile as ProfileData, type Settings as SettingsData, defaultSettings } from './domain/models';
import { repository } from './storage/repository';
import { ChatService } from './services/chat';
import { provider } from './services/provider';
import { explain, errorCode, AppError } from './services/errors';
import { isAndroid } from './services/native';
import { Home } from './screens/Home';
import { History } from './screens/History';
import { Chat } from './screens/Chat';
import { Profile } from './screens/Profile';
import { Settings } from './screens/Settings';
import { Onboarding } from './screens/Onboarding';
import { Shell } from './components/Shell';
import { Brand, Avatar } from './components/Brand';
import { Dialog } from './components/Dialog';
import { Icon } from './components/Icon';
import { ConversationList } from './components/ConversationList';

const service = new ChatService(repository, provider);
type Modal = 'profile' | 'mode' | 'rename' | 'delete' | null;
export default function App() {
  const [route, setRoute] = useState<Route>(initialRoute), [profile, setProfile] = useState<ProfileData | null>(null), [settings, setSettings] = useState(defaultSettings);
  const [chats, setChats] = useState<ChatSummary[]>([]), [current, setCurrent] = useState<Conversation | null>(null), [loaded, setLoaded] = useState(false), [splash, setSplash] = useState(true), [fatal, setFatal] = useState(false);
  const [dialog, setDialog] = useState<Modal>(null), [target, setTarget] = useState<ChatSummary | null>(null), [title, setTitle] = useState(''), [notice, setNotice] = useState(''), [warnings, setWarnings] = useState<string[]>([]), [busy, setBusy] = useState<Set<string>>(new Set()), [mutating, setMutating] = useState(false);
  const [entries, setEntries] = useState<CharacterEntry[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [unsaved, setUnsaved] = useState<Conversation | null>(null);
  const unsavedRef = useRef(unsaved); unsavedRef.current = unsaved;
  const active = useRef<string | null>(null), opening = useRef(0), dialogRef = useRef(dialog), routeRef = useRef(route), profileRef = useRef(profile);
  dialogRef.current = dialog; routeRef.current = route; profileRef.current = profile;
  useEffect(() => {
    let cancelled = false;
    void Promise.all([repository.initialize(), personas.list()]).then(([result, list]) => { if (cancelled) return; setEntries(list); setProfile(result.profile); setSettings(result.settings); setChats(result.chats); setWarnings(result.warnings); setLoaded(true); }).catch(() => { if (!cancelled) { setFatal(true); setLoaded(true); } });
    const timer = setTimeout(() => setSplash(false), 650);
    return () => { cancelled = true; clearTimeout(timer); };
  }, []);
  const navigate = useCallback((next: Partial<Route>) => {
    if (unsavedRef.current) { setNotice('Hay cambios sin guardar. Usa «Volver a guardar» antes de salir de la conversación.'); return; }
    opening.current++;
    setRoute(prev => ({ ...prev, ...next })); setDialog(null);
    if (next.page !== 'chat') { active.current = null; setCurrent(null); }
    window.scrollTo(0,0);
  }, []);
  const back = useCallback(() => {
    if (unsavedRef.current) { setNotice('Hay cambios sin guardar. Usa «Volver a guardar» antes de salir.'); return; }
    if (!profileRef.current) return;
    if (dialogRef.current) { setDialog(null); return; }
    const r = routeRef.current;
    if (r.page === 'chat') navigate({ page: 'history', chat: null });
    else if (r.page !== 'home') navigate({ page: 'home', chat: null });
    else if (isAndroid) void AndroidApp.exitApp();
  }, [navigate]);
  useEffect(() => {
    const handlePop = () => { back(); window.history.pushState({ genshin: true }, '', window.location.pathname); };
    window.history.pushState({ genshin: true }, '', window.location.pathname);
    window.addEventListener('popstate', handlePop);
    const registration = isAndroid ? AndroidApp.addListener('backButton', back) : null;
    return () => { window.removeEventListener('popstate', handlePop); void registration?.then(listener => listener.remove()); };
  }, [back]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 12000); return () => clearTimeout(timer); }, [notice]);
  const characters = entries.length ? entries.map(presentCharacter) : initialCharacters;
  const c = characters.find(c => c.id === route.character) ?? characters[0], themed = route.page === 'history' || route.page === 'chat';
  const theme = themed ? { '--theme': c.color, '--secondary': c.secondary, '--paper': c.background, '--accent': c.detail, '--ink': c.text } as CSSProperties : {};
  async function saveProfile(p: ProfileData) {
    try { await repository.saveProfile(p); setProfile(p); setDialog(null); }
    catch { setNotice(explain(new AppError('STORAGE'))); }
  }
  async function saveSettings(s: SettingsData) {
    try { await repository.saveSettings(s); setSettings(s); }
    catch { setNotice(explain(new AppError('STORAGE'))); }
  }
  async function open(chat: ChatSummary) {
    if (unsavedRef.current) { setNotice('Guarda los cambios pendientes antes de abrir otra conversación.'); return; }
    const token = ++opening.current;
    try { const value = await repository.load(chat.character, chat.id); if (token !== opening.current) return; active.current = chat.id; setCurrent(value); setRoute({ page: 'chat', character: chat.character, chat: chat.id }); }
    catch { setNotice('No se pudo abrir esta conversación. El archivo se conserva. Las demás conversaciones siguen disponibles.'); }
  }
  async function create(mode: Mode) {
    if (mutating) return; setMutating(true);
    try { const chat = await repository.create(c.id, mode); setChats(repository.list()); active.current = chat.id; setCurrent(chat); setRoute({ ...route, page: 'chat', chat: chat.id }); setDialog(null); }
    catch { setNotice(explain(new AppError('STORAGE'))); }
    finally { setMutating(false); }
  }
  async function mutate(op: 'rename' | 'delete') {
    if (!target || mutating || service.isBusy(target.id)) { if (target && service.isBusy(target.id)) setNotice('Espera a que termine la respuesta antes de cambiar esta conversación.'); return; }
    setMutating(true);
    try { if (op === 'rename') await repository.rename(target.character, target.id, title); else await repository.remove(target.character, target.id); setChats(repository.list()); setDialog(null); }
    catch { setNotice(explain(new AppError('STORAGE'))); }
    finally { setMutating(false); }
  }
  async function send(text: string, retry = false) {
    if (!current || !profile || service.isBusy(current.id) || unsavedRef.current) return;
    const id = current.id; setBusy(prev => new Set(prev).add(id));
    let latest: Conversation | null = null;
    try { await service.send(current, profile, text, chat => { latest = chat; if (active.current === id) setCurrent(chat); setChats(repository.list()); }, retry, text => setDrafts(prev => ({ ...prev, [id]: (prev[id] ?? '') + text }))); }
    catch (error) { if (errorCode(error) === 'STORAGE' && latest) setUnsaved(latest); setNotice(explain(error)); throw error; }
    finally { setDrafts(prev => ({ ...prev, [id]: '' })); setBusy(prev => { const next = new Set(prev); next.delete(id); return next; }); }
  }
  function list(items: ChatSummary[]) { return <ConversationList characters={characters} chats={items} open={chat => void open(chat)} rename={chat => { setTarget(chat); setTitle(chat.title); setDialog('rename'); }} remove={chat => { setTarget(chat); setDialog('delete'); }} />; }
  if (!loaded || splash) return <div className="splash runtime-splash" role="status"><Brand large /><p>Your AI. Your space.</p></div>;
  if (fatal) return <div className="empty-state" role="alert"><Brand /><h1>No se pudo abrir el almacenamiento</h1><p>Tus archivos no se han borrado. Reinicia la aplicación para volver a intentarlo.</p><button className="primary-button" onClick={() => window.location.reload()}>Volver a intentar</button></div>;
  return <div className={`app ${themed ? `theme-${c.id}` : ''} ${settings.compact ? 'compact' : ''} ${settings.decorations ? '' : 'no-decorations'}`} style={theme}>
    {profile && <Shell route={route} profile={profile} count={chats.length} navigate={navigate} characters={characters}>
      <div className={route.page === 'chat' ? 'conversation-workspace' : undefined}>
      {route.page === 'chat' && <aside className="chat-rail" aria-label="Conversaciones del personaje"><div className="section-heading"><h2>Tus historias</h2><button className="icon-button" aria-label="Crear otra conversación" onClick={() => setDialog('mode')}><Icon name="plus" /></button></div>{list(chats.filter(chat => chat.character === c.id))}</aside>}
      <main className={`${route.page === 'chat' ? 'chat-main' : 'main-content'} page-${route.page}`}>
        {!!warnings.length && <div className="status-message error" role="alert"><div>{warnings.map((w,i) => <p key={i}>{w}</p>)}<button className="text-button" onClick={() => setWarnings([])}>Entendido</button></div></div>}
        {route.page !== 'home' && route.page !== 'chat' && <button className="back-link" onClick={back}><Icon name="back" size={18} />Volver a mi rincón</button>}
        {route.page === 'home' && <Home characters={characters} manage={() => navigate({ page: 'characters' })} profile={profile} select={id => navigate({ page: 'history', character: id, chat: null })} all={() => navigate({ page: 'all' })}>{chats.length ? list(chats.slice(0,2)) : <div className="empty-mini">Tus nuevas historias aparecerán aquí.</div>}</Home>}
        {(route.page === 'history' || route.page === 'all') && <History character={route.page === 'history' ? c : undefined} count={chats.filter(chat => route.page === 'all' || chat.character === c.id).length} create={() => route.page === 'history' ? setDialog('mode') : navigate({ page: 'home' })}>{list(chats.filter(chat => route.page === 'all' || chat.character === c.id))}</History>}
        {route.page === 'chat' && current && <>
          {unsaved && <div className="status-message error" role="alert"><p>Hay mensajes que solo están en memoria. No cierres la aplicación todavía.</p><button className="secondary-button" onClick={() => { void repository.save(unsaved).then(() => { setUnsaved(null); setChats(repository.list()); }).catch(() => setNotice(explain(new AppError('STORAGE')))); }}>Volver a guardar</button></div>}
          <Chat key={current.id} chat={current} draft={drafts[current.id] ?? ''} cancel={isAndroid && busy.has(current.id) ? () => service.cancel(current.id) : undefined} character={c} busy={busy.has(current.id) || !!unsaved} send={send} back={back} settings={() => navigate({ page: 'settings' })} />
        </>}
        {route.page === 'profile' && <Profile profile={profile} edit={() => setDialog('profile')} save={saveProfile} />}
        {route.page === 'characters' && <Characters entries={entries} reload={async () => setEntries(await personas.list())} />}
        {route.page === 'settings' && <Settings settings={settings} save={saveSettings} editProfile={() => setDialog('profile')} />}
      </main>
      </div>
    </Shell>}
    {(!profile || dialog === 'profile') && <Dialog error={notice} close={() => setDialog(null)} mandatory={!profile}><Onboarding profile={profile} save={saveProfile} /></Dialog>}
    {dialog && dialog !== 'profile' && <Dialog error={notice} close={() => { if (!mutating) setDialog(null); }}>
      {dialog === 'mode' && <><Avatar character={c} size="large" /><span className="eyebrow">UNA NUEVA HISTORIA CON {c.name.toUpperCase()}</span><h2 id="modal-title">¿Qué te apetece hoy?</h2><p>Elige el espíritu de esta conversación.</p>{(['personaje','general'] as Mode[]).map(mode => <button key={mode} className={`mode-card ${mode === 'general' ? 'general' : ''}`} disabled={mutating} onClick={() => void create(mode)}><span className="mode-icon"><Icon name={mode === 'general' ? 'book' : 'mask'} size={26} /></span><span><strong>Modo {mode === 'general' ? 'General' : 'Personaje'}</strong><p>{mode === 'general' ? 'Aprende y resuelve dudas con el estilo de tu personaje. Sin búsqueda web.' : 'Conversa, bromea y vive pequeñas aventuras en el mundo del personaje.'}</p><small>{mode === 'general' ? 'Para ideas, estudios y programación' : 'Para imaginar, reír y desconectar'}</small></span><Icon name="arrow" size={18} /></button>)}<p className="modal-footnote">El modo queda asociado a esta conversación.</p></>}
      {dialog === 'rename' && <><span className="modal-symbol"><Icon name="edit" size={26} /></span><h2 id="modal-title">Dale un nuevo nombre</h2><p>Para encontrar esta historia fácilmente.</p><form onSubmit={e => { e.preventDefault(); void mutate('rename'); }}><label className="field-label" htmlFor="chat-title">Título de la conversación</label><input id="chat-title" required maxLength={70} value={title} onChange={e => setTitle(e.target.value)} /><button className="primary-button full-width" disabled={mutating || !title.trim()}>Guardar nombre</button></form></>}
      {dialog === 'delete' && <><span className="modal-symbol"><Icon name="trash" size={26} /></span><h2 id="modal-title">¿Eliminar esta conversación?</h2><p>«{target?.title}» se eliminará de este dispositivo. Esta acción no se puede deshacer.</p><div className="modal-actions"><button className="secondary-button" disabled={mutating} onClick={() => setDialog(null)}>Mejor conservarla</button><button className="danger-button" disabled={mutating} onClick={() => void mutate('delete')}>Sí, eliminar</button></div></>}
    </Dialog>}
    {notice && profile && !dialog && <div className="toast" role="alert"><span>{notice}</span><button className="icon-button" onClick={() => setNotice('')} aria-label="Cerrar aviso"><Icon name="close" /></button></div>}
  </div>;
}
