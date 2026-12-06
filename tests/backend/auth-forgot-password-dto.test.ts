import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forgotPasswordSchema } from '../../backend/src/modules/auth/dtos/auth.dto.ts';

test('forgotPasswordSchema acepta únicamente un correo y recorta espacios externos', () => {
  const result = forgotPasswordSchema.safeParse({ email: '  FAMILIA@ASHAKIDS.TEST  ' });

  assert.equal(result.success, true);
  if (result.success) {
    // El DTO recorta espacios y conserva la capitalización recibida.
    assert.deepEqual(result.data, { email: 'FAMILIA@ASHAKIDS.TEST' });
  }
});

test('forgotPasswordSchema acepta únicamente un código y recorta espacios sin importar el case', () => {
  const lower = forgotPasswordSchema.safeParse({ codigo_usuario: '  a00001  ' });
  const upper = forgotPasswordSchema.safeParse({ codigo_usuario: '  A00001  ' });

  assert.equal(lower.success, true);
  assert.equal(upper.success, true);
  if (lower.success) assert.deepEqual(lower.data, { codigo_usuario: 'a00001' });
  if (upper.success) assert.deepEqual(upper.data, { codigo_usuario: 'A00001' });
});

test('forgotPasswordSchema rechaza ambos identificadores o ninguno', () => {
  assert.equal(
    forgotPasswordSchema.safeParse({ email: 'familia@example.test', codigo_usuario: 'a00001' }).success,
    false,
  );
  assert.equal(forgotPasswordSchema.safeParse({}).success, false);
});

test('forgotPasswordSchema rechaza un código vacío o compuesto solo por espacios', () => {
  assert.equal(forgotPasswordSchema.safeParse({ codigo_usuario: '' }).success, false);
  assert.equal(forgotPasswordSchema.safeParse({ codigo_usuario: '   ' }).success, false);
});
