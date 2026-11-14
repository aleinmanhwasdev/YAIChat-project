import { expect, it } from 'vitest';
import { AppError, errorCode, explain, explainDiagnostic } from '../../src/services/errors';

it('distinguishes a local key format failure from Google authentication and authorization failures', () => {
  const local = explain(new AppError('KEY_FORMAT'));
  expect(local).toContain('No se envió a Google');
  expect(explain(new AppError('INVALID_KEY'))).toContain('Google rechazó');
  expect(explain(new AppError('PERMISSION_DENIED'))).toContain('permisos');
  expect(explain(new AppError('MODEL_UNAVAILABLE'))).toContain('modelo');
  expect(explain(new AppError('QUOTA'))).toContain('cuota');
  expect(explain(new AppError('OFFLINE'))).toContain('internet');
});

it('diagnostics distinguish HTTP 504 and local timeouts without claiming fixture chat persistence', () => {
  expect(explainDiagnostic('SERVER_TIMEOUT')).toContain('HTTP 504');
  expect(explainDiagnostic('SERVER_TIMEOUT')).toContain('en el servidor');
  expect(explainDiagnostic('READ_TIMEOUT')).toContain('local de lectura');
  expect(explainDiagnostic('CONNECT_TIMEOUT')).toContain('local de conexión');
  expect(explainDiagnostic('SERVICE_UNAVAILABLE')).toContain('HTTP 503');
  for (const code of ['SERVER_TIMEOUT','SERVICE_UNAVAILABLE','READ_TIMEOUT','EMPTY_RESPONSE','JSON_INVALID']) {
    expect(explainDiagnostic(code)).not.toContain('guardado');
    expect(errorCode({ code, message: 'fictitious-private-error' })).toBe(code);
  }
  expect(explainDiagnostic('fictitious-private-error')).not.toContain('fictitious-private-error');
});

it('never exposes untrusted error details or inherited object keys to the UI', () => {
  for (const code of ['KEY_FORMAT', 'INVALID_KEY', 'PERMISSION_DENIED', 'toString', '__proto__', 'constructor']) {
    const error = { code, message: 'fictitious-private-credential-do-not-show' };
    expect(explain(error)).not.toContain('fictitious-private');
    if (['toString', '__proto__', 'constructor'].includes(code)) expect(errorCode(error)).toBe('SERVICE');
  }
});

it('explains the minimal-generation prerequisite without suggesting another HTTP request', () => {
  const result = explainDiagnostic('DIAGNOSTIC_PREREQUISITE');
  expect(result).toContain('Varesa permanece bloqueada');
  expect(result).toContain('no se envió una solicitud adicional');
  expect(result).toContain('finaliza la sesión');
  expect(explain({ code: 'DIAGNOSTIC_PREREQUISITE', message: 'PRIVATE_FIXTURE' })).not.toContain('PRIVATE_FIXTURE');
});
