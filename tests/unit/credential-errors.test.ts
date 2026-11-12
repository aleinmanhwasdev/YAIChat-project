import { expect, it } from 'vitest';
import { AppError, errorCode, explain } from '../../src/services/errors';

it('distinguishes a local key format failure from Google authentication and authorization failures', () => {
  const local = explain(new AppError('KEY_FORMAT'));
  expect(local).toContain('No se envió a Google');
  expect(explain(new AppError('INVALID_KEY'))).toContain('Google rechazó');
  expect(explain(new AppError('PERMISSION_DENIED'))).toContain('permisos');
  expect(explain(new AppError('MODEL_UNAVAILABLE'))).toContain('modelo');
  expect(explain(new AppError('QUOTA'))).toContain('cuota');
  expect(explain(new AppError('OFFLINE'))).toContain('internet');
});

it('never exposes untrusted error details or inherited object keys to the UI', () => {
  for (const code of ['KEY_FORMAT', 'INVALID_KEY', 'PERMISSION_DENIED', 'toString', '__proto__', 'constructor']) {
    const error = { code, message: 'fictitious-private-credential-do-not-show' };
    expect(explain(error)).not.toContain('fictitious-private');
    if (['toString', '__proto__', 'constructor'].includes(code)) expect(errorCode(error)).toBe('SERVICE');
  }
});
