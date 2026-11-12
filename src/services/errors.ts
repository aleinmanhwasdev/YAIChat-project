import type { ErrorCode } from '../domain/models';
export class AppError extends Error {
  constructor(public code: ErrorCode) { super(code); }
}
const messages: Record<ErrorCode, string> = {
  NO_KEY: 'Guarda tu API Key de Gemini en Ajustes antes de enviar.',
  INVALID_KEY: 'Gemini no acepta esta clave o sus permisos. Actualízala en Ajustes.',
  OFFLINE: 'No se pudo conectar a internet. Tu mensaje sigue guardado; puedes reintentar.',
  QUOTA: 'Se alcanzó la cuota o el límite de solicitudes. Espera y revisa las cuotas de tu proyecto en Google AI Studio.',
  MODEL_UNAVAILABLE: 'El modelo configurado no está disponible para esta clave. No se cambiará a otro modelo ni a un servicio de pago.',
  TIMEOUT: 'Gemini tardó demasiado. El mensaje está guardado; puedes reintentar. La solicitud anterior podría haber consumido cuota.',
  BLOCKED: 'Gemini no devolvió texto por sus filtros o límites. Puedes iniciar otra conversación.',
  SERVICE: 'Gemini no completó la respuesta. Puedes reintentar; la petición anterior podría haber consumido cuota.',
  UNSUPPORTED: 'Las claves y la conexión real solo están disponibles en la aplicación Android. La vista web permite probar la interfaz y el historial.',
  STORAGE: 'No se pudo guardar o leer el archivo local. No borres los datos de la aplicación; vuelve a intentarlo.',
  BUSY: 'Esta conversación ya tiene una solicitud en curso.',
};
export function errorCode(error: unknown): ErrorCode {
  const code = error instanceof AppError ? error.code : typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  return code in messages ? code as ErrorCode : 'SERVICE';
}
export const explain = (error: unknown) => messages[errorCode(error)];
