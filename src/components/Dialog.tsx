import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';
export function Dialog({ children, close, mandatory = false, error = '' }: { children: ReactNode; close: () => void; mandatory?: boolean; error?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return <dialog ref={ref} className="modal native-dialog" aria-labelledby="modal-title" onCancel={e => { e.preventDefault(); if (!mandatory) close(); }}>
    {!mandatory && <button className="icon-button modal-close" onClick={close} aria-label="Cerrar diálogo"><Icon name="close" /></button>}
    {children}
    {error && <div className="status-message error" role="alert">{error}</div>}
  </dialog>;
}
