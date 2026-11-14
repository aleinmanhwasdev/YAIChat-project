import type { ErrorCode } from '../domain/models';
export class AppError extends Error {
  constructor(public code: ErrorCode) { super(code); }
}
const messages: Record<ErrorCode, string> = {
  NO_KEY: 'Guarda tu API Key de Gemini en Ajustes antes de enviar.',
  KEY_FORMAT: 'El formato de la clave no está admitido por la aplicación. No se envió a Google. Comprueba que esté completa, sin espacios ni caracteres de control y dentro del límite de 4096 caracteres.',
  INVALID_KEY: 'Google rechazó la credencial de Gemini. Comprueba su vigencia y actualízala en Ajustes.',
  PERMISSION_DENIED: 'Google denegó el acceso. Revisa los permisos de la credencial, las restricciones de la API y el acceso de tu proyecto.',
  OFFLINE: 'No se pudo conectar a internet. Tu mensaje sigue guardado; puedes reintentar.',
  QUOTA: 'Se alcanzó la cuota o el límite de solicitudes. Espera y revisa las cuotas de tu proyecto en Google AI Studio.',
  MODEL_UNAVAILABLE: 'El modelo configurado no está disponible para esta clave. No se cambiará a otro modelo ni a un servicio de pago.',
  TIMEOUT: 'Gemini tardó demasiado. El mensaje está guardado; puedes reintentar. La solicitud anterior podría haber consumido cuota.',
  BLOCKED: 'Gemini no devolvió texto por sus filtros o límites. Puedes iniciar otra conversación.',
  SERVICE: 'Gemini no completó la respuesta. Puedes reintentar; la petición anterior podría haber consumido cuota.',
  UNSUPPORTED: 'Las claves y la conexión real solo están disponibles en la aplicación Android. La vista web permite probar la interfaz y el historial.',
  STORAGE: 'No se pudo guardar o leer el archivo local. No borres los datos de la aplicación; vuelve a intentarlo.',
  BUSY: 'Esta conversación ya tiene una solicitud en curso.',
  REQUEST_INVALID: 'Google rechazó la estructura o los parámetros de la solicitud (HTTP 400), o la validación local impidió enviarla. Tu mensaje permanece guardado.',
  HTTP_TIMEOUT: 'Google devolvió HTTP 408. Tu mensaje permanece guardado; no es un timeout local de Android.',
  SERVER_TIMEOUT: 'Google devolvió HTTP 504: agotó el tiempo de procesamiento en el servidor. Tu mensaje permanece guardado; la petición podría haber consumido cuota.',
  SERVICE_INTERNAL: 'Gemini devolvió un error interno (HTTP 500). Tu mensaje permanece guardado.',
  SERVICE_UNAVAILABLE: 'Gemini no está disponible temporalmente (HTTP 503). Es posible que sus servidores estén saturados. Tu mensaje permanece guardado.',
  CONNECT_TIMEOUT: 'Android agotó los 15 segundos para establecer la conexión. Tu mensaje permanece guardado.',
  WRITE_TIMEOUT: 'Android agotó el tiempo durante el envío. Tu mensaje permanece guardado; la solicitud podría haber consumido cuota.',
  READ_TIMEOUT: 'Android agotó los 60 segundos de espera de lectura. Tu mensaje permanece guardado; la solicitud podría seguir procesándose y consumir cuota.',
  DNS_ERROR: 'No se pudo resolver la dirección de Google (DNS). Tu mensaje permanece guardado.',
  TLS_ERROR: 'No se pudo completar la conexión segura (TLS). Tu mensaje permanece guardado.',
  NETWORK_ERROR: 'La conexión de red falló o se interrumpió. Tu mensaje permanece guardado; una solicitud iniciada podría haber consumido cuota.',
  JSON_INVALID: 'La respuesta recibida no contiene un documento JSON válido. Tu mensaje permanece guardado.',
  EMPTY_RESPONSE: 'Gemini devolvió una respuesta sin texto utilizable. Tu mensaje permanece guardado; consulta la finalización en el diagnóstico.',
  RESPONSE_INVALID: 'La respuesta recibida tiene una estructura o finalización no admitida. Tu mensaje permanece guardado.',
  DIAGNOSTIC_ACTIVE: 'Hay una sesión de diagnóstico activa. Finalízala en Ajustes antes de usar las conversaciones o la comprobación habitual.',
  DIAGNOSTIC_INACTIVE: 'Inicia una sesión de diagnóstico antes de ejecutar las pruebas.',
  DIAGNOSTIC_LIMIT: 'Se alcanzó el límite de tres intentos de esta sesión. No se enviaron solicitudes adicionales.',
  DIAGNOSTIC_PREREQUISITE: 'La generación mínima no recibió texto válido. Varesa permanece bloqueada; no se envió una solicitud adicional. Copia el informe y finaliza la sesión.',
  DIAGNOSTIC_ORDER: 'Ejecuta las pruebas en orden: modelo, generación mínima y Varesa.',
  DIAGNOSTIC_COOLDOWN: 'Espera al menos 60 segundos entre las pruebas. No se envió una solicitud adicional.',
};
export function errorCode(error: unknown): ErrorCode {
  const code = error instanceof AppError ? error.code : typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  return Object.prototype.hasOwnProperty.call(messages, code) ? code as ErrorCode : 'SERVICE';
}
export const explain = (error: unknown) => messages[errorCode(error)];

// Diagnostic fixtures are deliberately never inserted into a conversation or saved as chat history.
const diagnosticMessages: Partial<Record<ErrorCode, string>> = {
  REQUEST_INVALID: 'Solicitud o parámetros inválidos. Consulta HTTP y etapa para distinguir rechazo de Google y validación local.',
  HTTP_TIMEOUT: 'Google respondió HTTP 408.',
  SERVER_TIMEOUT: 'Google respondió HTTP 504: agotó el tiempo de procesamiento en el servidor.',
  SERVICE_INTERNAL: 'Error interno de Gemini (HTTP 500).',
  SERVICE_UNAVAILABLE: 'Gemini no está disponible temporalmente (HTTP 503). Es posible que sus servidores estén saturados.',
  CONNECT_TIMEOUT: 'Timeout local de conexión: 15 segundos para establecerla.',
  WRITE_TIMEOUT: 'Timeout local durante el envío de la solicitud.',
  READ_TIMEOUT: 'Timeout local de lectura: 60 segundos sin recibir los datos esperados.',
  DNS_ERROR: 'No se pudo resolver la dirección de Google (DNS).',
  TLS_ERROR: 'Falló la conexión segura (TLS).',
  NETWORK_ERROR: 'Falló o se interrumpió la conexión de red.',
  JSON_INVALID: 'La respuesta recibida no es un documento JSON válido.',
  EMPTY_RESPONSE: 'Respuesta sin texto utilizable. Revisa la finalización; MAX_TOKENS puede incluir razonamiento sin texto final.',
  RESPONSE_INVALID: 'Estructura o finalización de respuesta no admitida.',
  BLOCKED: 'El proveedor indicó un bloqueo de contenido.',
  SERVICE: 'La prueba no se completó. No se repetirá automáticamente.',
  NO_KEY: 'No hay una clave guardada en esta instalación Android independiente.',
};
export function explainDiagnostic(code: string) {
  const safe = errorCode({ code });
  return diagnosticMessages[safe] ?? messages[safe];
}
