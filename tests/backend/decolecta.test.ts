import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DecolectaService } from '../../backend/dist/infrastructure/decolecta/decolecta.service.js';
import { settings } from '../../backend/dist/core/config.js';

describe('Decolecta DNI RENIEC & SUNAT RUC Integration Tests (TypeScript)', () => {
  it('1. Detects configuration mode gracefully without throwing exceptions', () => {
    const configured = DecolectaService.isConfigured();
    assert.equal(typeof configured, 'boolean');
  });

  it('2. Rejects invalid DNI formats (non-numeric, less or more than 8 digits)', async () => {
    const invalidInputs = ['', '1234567', '123456789', '1234ABCD', 'abcdefgh'];
    for (const input of invalidInputs) {
      const res = await DecolectaService.consultarDni(input);
      assert.equal(res.success, false);
      assert.ok(res.message);
      assert.match(res.message, /8 dígitos/);
    }
  });

  it('3. Successfully returns synthetic person identification data for a valid 8-digit DNI', async (t) => {
    const validDni = '70854321';
    t.mock.method(globalThis, 'fetch', async (input) => {
      const url = new URL(String(input));
      assert.equal(url.pathname, '/v1/reniec/dni');
      assert.equal(url.searchParams.get('numero'), validDni);
      return new Response(JSON.stringify({
        numero: validDni,
        first_name: 'Persona Sintetica',
        first_last_name: 'Prueba',
        second_last_name: 'Local',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    const res = await DecolectaService.consultarDni(validDni);

    assert.equal(res.success, true);
    assert.ok(res.data);
    assert.equal(res.data.numero, validDni);
    assert.ok(res.data.nombres.length > 0);
    assert.ok(res.data.apellidos.length > 0);
    assert.ok(res.data.nombreCompleto.length > 0);
    assert.ok(['DECOLECTA_RENIEC', 'MOCK_DESARROLLO'].includes(res.data.fuente));
  });

  it('4. Rejects invalid RUC formats (non-numeric, less or more than 11 digits)', async () => {
    const invalidRucs = ['', '201000709', '201000709701', '2010007097A'];
    for (const input of invalidRucs) {
      const res = await DecolectaService.consultarRuc(input);
      assert.equal(res.success, false);
      assert.ok(res.message);
      assert.match(res.message, /11 dígitos/);
    }
  });

  it('5. Successfully returns synthetic fiscal data for a valid 11-digit RUC', async (t) => {
    const validRuc = '20100070970';
    t.mock.method(globalThis, 'fetch', async (input) => {
      const url = new URL(String(input));
      assert.equal(url.pathname, '/v1/sunat/ruc');
      assert.equal(url.searchParams.get('numero'), validRuc);
      return new Response(JSON.stringify({
        numero_documento: validRuc,
        razon_social: 'Empresa Sintetica de Prueba',
        estado: 'ACTIVO',
        condicion: 'HABIDO',
        direccion: 'Calle de Prueba 123',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    const res = await DecolectaService.consultarRuc(validRuc);

    assert.equal(res.success, true);
    assert.ok(res.data);
    assert.equal(res.data.numero, validRuc);
    assert.ok(res.data.razonSocial.length > 0);
    assert.ok(['ACTIVO', 'INACTIVO', 'BAJA'].includes(res.data.estado));
    assert.ok(['DECOLECTA_SUNAT', 'MOCK_DESARROLLO'].includes(res.data.fuente));
  });

  it('6. Handles unexpected errors safely without throwing unhandled exceptions', async () => {
    const resDni = await DecolectaService.consultarDni('   ');
    assert.equal(resDni.success, false);
    const resRuc = await DecolectaService.consultarRuc('   ');
    assert.equal(resRuc.success, false);
  });

  it('7. Returns NOT_CONFIGURED error without mock data in production when token is missing', async () => {
    const prevEnv = settings.ENVIRONMENT;
    const prevToken = settings.DECOLECTA_TOKEN;
    settings.ENVIRONMENT = 'production';
    settings.DECOLECTA_TOKEN = '';
    try {
      const resDni = await DecolectaService.consultarDni('70854321');
      assert.equal(resDni.success, false);
      assert.equal(resDni.code, 'NOT_CONFIGURED');
      assert.equal(resDni.data, undefined);
      assert.equal(resDni.simulated, undefined);
      assert.ok(resDni.message);
      assert.match(resDni.message, /no está configurado/i);

      const resRuc = await DecolectaService.consultarRuc('20100070970');
      assert.equal(resRuc.success, false);
      assert.equal(resRuc.code, 'NOT_CONFIGURED');
      assert.equal(resRuc.data, undefined);
      assert.equal(resRuc.simulated, undefined);
      assert.ok(resRuc.message);
      assert.match(resRuc.message, /no está configurado/i);
    } finally {
      settings.ENVIRONMENT = prevEnv;
      settings.DECOLECTA_TOKEN = prevToken;
    }
  });

  it('8. Returns clearly marked simulated mock data in development when token is missing', async () => {
    const prevEnv = settings.ENVIRONMENT;
    const prevToken = settings.DECOLECTA_TOKEN;
    settings.ENVIRONMENT = 'development';
    settings.DECOLECTA_TOKEN = '';
    try {
      const resDni = await DecolectaService.consultarDni('70854321');
      assert.equal(resDni.success, true);
      assert.equal(resDni.code, 'NOT_CONFIGURED');
      assert.equal(resDni.simulated, true);
      assert.ok(resDni.data);
      assert.equal(resDni.data.fuente, 'MOCK_DESARROLLO');

      const resRuc = await DecolectaService.consultarRuc('20100070970');
      assert.equal(resRuc.success, true);
      assert.equal(resRuc.code, 'NOT_CONFIGURED');
      assert.equal(resRuc.simulated, true);
      assert.ok(resRuc.data);
      assert.equal(resRuc.data.fuente, 'MOCK_DESARROLLO');
    } finally {
      settings.ENVIRONMENT = prevEnv;
      settings.DECOLECTA_TOKEN = prevToken;
    }
  });
});
