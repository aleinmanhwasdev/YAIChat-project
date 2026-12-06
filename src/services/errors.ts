import type { ErrorCode } from '../domain/models';
export class AppError extends Error {
  constructor(public code: ErrorCode) { super(code); }
}
const messages: Record<ErrorCode, string> = {
  NO_KEY: 'Guarda tu API Key del proveedor en Ajustes antes de enviar.',
  INVALID_KEY: 'El proveedor no acepta esta clave o sus permisos. Actualízala en Ajustes.',
  OFFLINE: 'No se pudo conectar a internet. Tu mensaje sigue guardado; puedes reintentar.',
  QUOTA: 'Se alcanzó la cuota o el límite de solicitudes. Espera y revisa las cuotas de tu proyecto en la consola del proveedor.',
  MODEL_UNAVAILABLE: 'Elige un modelo disponible para tu clave en Ajustes. Tu conversación permanece guardada.',
  TIMEOUT: 'El proveedor tardó demasiado. El mensaje está guardado; puedes reintentar. La solicitud anterior podría haber consumido cuota.',
  BLOCKED: 'El proveedor no devolvió texto por sus filtros o límites. Puedes iniciar otra conversación.',
  SERVICE: 'El proveedor no completó la respuesta. Puedes reintentar; la petición anterior podría haber consumido cuota.',
  UNSUPPORTED: 'Las claves y la conexión real solo están disponibles en la aplicación Android. La vista web permite probar la interfaz y el historial.',
  STORAGE: 'No se pudo guardar o leer el archivo local. No borres los datos de la aplicación; vuelve a intentarlo.',
  CONTEXT_LIMIT: 'El mensaje y las instrucciones superan el presupuesto del modelo. Acorta el mensaje o la definición del personaje.',
  CANCELLED: 'Solicitud detenida. El proveedor podría haber procesado parte de la petición.',
  BUSY: 'Esta conversación ya tiene una solicitud en curso.',
};
export function errorCode(error: unknown): ErrorCode {
  const code = error instanceof AppError ? error.code : typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  return Object.prototype.hasOwnProperty.call(messages, code) ? code as ErrorCode : 'SERVICE';
}
export const explain = (error: unknown) => messages[errorCode(error)];
