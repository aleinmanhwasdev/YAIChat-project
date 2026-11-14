import { useEffect, useState } from 'react';
import { Native, isAndroid, type DiagnosticKind, type DiagnosticStatus } from '../services/native';
import { personalityInstruction } from '../personalities';
import { explain, explainDiagnostic } from '../services/errors';

const tests: { kind: DiagnosticKind; label: string }[] = [
  { kind: 'model', label: '1. Consultar modelo (GET)' },
  { kind: 'minimal', label: '2. Generación mínima (POST)' },
  { kind: 'varesa', label: '3. Generación Varesa (POST)' },
];
export function GeminiDiagnostics({ ready, onActive }: { ready: boolean; onActive: (active: boolean) => void }) {
  const [status, setStatus] = useState<DiagnosticStatus | null>(null);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const [deadline, setDeadline] = useState(0), [now, setNow] = useState(Date.now);
  const wait = Math.max(0, deadline - now);
  const minimalSucceeded = status?.results.some(result => result.test === 'minimal' && result.code === 'TEXT_OK') ?? false;
  useEffect(() => {
    if (!isAndroid) return;
    let mounted = true;
    // Local metadata only. Opening Settings never calls Gemini.
    void Promise.resolve().then(() => Native.diagnosticStatus()).then(value => { if (mounted) { setStatus(value); setDeadline(Date.now() + value.waitMs); setNow(Date.now()); onActive(value.active); } })
      .catch(() => { if (mounted) setNotice('No se pudo leer el estado local del diagnóstico. No se envió ninguna prueba.'); });
    return () => { mounted = false; };
  }, [onActive]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!isAndroid || !status?.running || busy) return;
    const timer = window.setInterval(() => {
      void Native.diagnosticStatus().then(value => { setStatus(value); setDeadline(Date.now() + value.waitMs); setNow(Date.now()); onActive(value.active); }).catch(() => {});
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status?.running, busy, onActive]);
  async function action(operation: () => Promise<DiagnosticStatus>, success = '') {
    if (busy) return;
    setBusy(true); setNotice('');
    try { const value = await operation(); setStatus(value); setDeadline(Date.now() + value.waitMs); setNow(Date.now()); onActive(value.active); setNotice(success); }
    catch (error) {
      setNotice(explain(error));
      try { const value = await Native.diagnosticStatus(); setStatus(value); setDeadline(Date.now() + value.waitMs); setNow(Date.now()); onActive(value.active); } catch { /* Keep the last safe state. */ }
    }
    finally { setBusy(false); }
  }
  async function copy() {
    if (busy) return;
    setBusy(true);
    try { await Native.copyDiagnosticReport(); setNotice('Informe anonimizado copiado al portapapeles local. No se ha subido a ningún servidor.'); }
    catch (error) { setNotice(explain(error)); }
    finally { setBusy(false); }
  }
  return <section className="gemini-diagnostics" aria-labelledby="diagnostics-title">
    <h3 id="diagnostics-title">Diagnóstico de conexión Gemini</h3>
    <p>Pruebas manuales con mensajes ficticios, sin historial personal. Máximo tres intentos por sesión, separados por al menos 60 segundos. Sin reintentos automáticos ni búsquedas.</p>
    <p>La consulta GET solo comprueba metadatos. Para comprobar generación hace falta recibir texto en una prueba POST.</p>
    <p>Varesa solo se habilita si la generación mínima recibe texto válido. Si falla, copia el informe y finaliza la sesión.</p>
    {!isAndroid && <small>Disponible en el APK Android de diagnóstico.</small>}
    {isAndroid && <>
      <p>Modelo: <strong>{status?.model ?? 'leyendo configuración local…'}</strong>{status && <> · API {status.apiVersion} · Razonamiento {status.thinkingLevel}</>}</p>
      <p role="status">Intentos: {status?.attempts ?? 0}/3 · {status?.active ? 'Sesión activa' : 'Sesión cerrada'}{wait > 0 && ` · Espera ${Math.ceil(wait / 1000)} s`}</p>
      {!status?.active && <button className="secondary-button" disabled={!status || !ready || busy} onClick={() => void action(() => Native.startDiagnostics(), 'Sesión iniciada. Cada botón ejecuta una única prueba.')} >Iniciar sesión de diagnóstico</button>}
      {status?.active && <>
        <small>Durante esta sesión se bloquean las conversaciones y la comprobación habitual para respetar el límite. Un fallo también consume su intento; no vuelvas a probarlo automáticamente.</small>
        <div className="diagnostic-actions">{tests.map(({ kind, label }, index) => <button key={kind} className="secondary-button"
          disabled={!ready || busy || status.running || wait > 0 || status.attempts !== index || (kind === 'varesa' && !minimalSucceeded)}
          onClick={() => void action(() => Native.runDiagnostic(kind === 'varesa' ? { test: kind, systemInstruction: personalityInstruction('varesa') } : { test: kind }))}>
          {label}{status.attempts > index ? ' · realizado' : ''}
        </button>)}</div>
        {status.attempts === 2 && !status.running && !minimalSucceeded && <p role="status">El POST mínimo no recibió texto válido. Varesa permanece bloqueada; no se enviará la tercera prueba.</p>}
        <button className="secondary-button" disabled={busy || status.running} onClick={() => void action(() => Native.finishDiagnostics(), 'Sesión cerrada. El informe se conserva hasta que inicies otra sesión.')} >Finalizar sesión</button>
      </>}
      {busy && <p role="status">Procesando una acción. No se repetirá automáticamente.</p>}
      {!!status?.results.length && <>
        <ol className="diagnostic-results">{status.results.map(result => <li key={result.test}>
          <strong>{tests.find(test => test.kind === result.test)?.label}</strong><br />
          HTTP: {result.httpStatus ?? 'sin respuesta HTTP'} · {(result.durationMs / 1000).toFixed(1)} s · Etapa: {result.stage}<br />
          {result.code === 'METADATA_OK' ? 'Metadatos disponibles; generación POST no comprobada.' : result.code === 'TEXT_OK' ? 'Texto recibido; contenido excluido del informe.' : result.code === 'INTERRUPTED' ? 'Intento interrumpido. Se conserva como consumido y no se repetirá automáticamente.' : result.code === 'RUNNING' ? 'Solicitud en curso.' : explainDiagnostic(result.code)}
          <small>Código: {result.code} · Finalización: {result.finishReason}</small>
        </li>)}</ol>
        <details><summary>Ver informe técnico anonimizado</summary><pre className="diagnostic-report">{status.report}</pre></details>
        <button className="secondary-button" disabled={busy || status.running} onClick={() => void copy()}>Copiar informe anonimizado</button>
      </>}
      {status?.storageWarning && <p role="status">El último resultado solo pudo conservarse en memoria. Copia el informe antes de cerrar la aplicación.</p>}
    </>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}
