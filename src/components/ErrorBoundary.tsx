import { Component, type ReactNode } from 'react';
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <main className="empty-state" role="alert"><h1>No se pudo mostrar esta pantalla</h1><p>Reabre la aplicación. Los archivos guardados se conservan.</p><button className="primary-button" onClick={() => window.location.reload()}>Volver a abrir</button></main>;
    return this.props.children;
  }
}
