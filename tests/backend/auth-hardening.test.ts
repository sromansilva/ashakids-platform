import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { once } from 'node:events';
const require = createRequire(new URL('../../backend/package.json', import.meta.url));
const argon2 = require('@node-rs/argon2');
const { pool } = await import('../../backend/dist/core/database.js');
const { settings } = await import('../../backend/dist/core/config.js');
const { migrateAuthSecurity } = await import('../../backend/dist/modules/auth/auth.migration.js');
const { createApp } = await import('../../backend/dist/app.js');
const { createSessionToken } = await import('../../backend/dist/core/security/session-token.js');
const { generateTotpCode } = await import('../../backend/dist/core/security/totp.js');

// Requiere PostgreSQL aislado: se omite salvo que se declare explícitamente una base de prueba.
const isolatedDb =
  process.env.ASHAKIDS_RUN_DB_E2E === '1' &&
  settings.ENVIRONMENT === 'test' &&
  ['localhost', '127.0.0.1', '::1'].includes(settings.DB_HOST) &&
  /_(test|e2e)$/.test(settings.DB_NAME);
const skipDb = isolatedDb ? false : 'requiere ASHAKIDS_RUN_DB_E2E=1, ENVIRONMENT=test, DB local y DB_NAME terminado en _test o _e2e';
if (!isolatedDb) await pool.end();

test('endurecimiento de acceso con base local aislada', { skip: skipDb }, async (t) => {
  await migrateAuthSecurity();
  const code = `z${String(Date.now()).slice(-5)}`;
  const hash = await argon2.hash('Clave-segura-para-prueba-2026');
  const user = (await pool.query(`INSERT INTO usuarios(nombres,apellidos,codigo_usuario,email,password_hash,activo) VALUES ('Prueba','V190',$1,$2,$3,true) RETURNING id_usuario`, [code, `${code}@example.invalid`,hash])).rows[0];
  await pool.query(`INSERT INTO usuario_roles(id_usuario,id_rol,activo) SELECT $1,id_rol,true FROM roles WHERE nombre_rol='PADRE' LIMIT 1`,[user.id_usuario]);
  const server = createApp().listen(0, '127.0.0.1'); await once(server,'listening');
  t.after(async () => { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); await pool.query('DELETE FROM sesiones_autenticacion WHERE id_usuario=$1',[user.id_usuario]); await pool.query('DELETE FROM usuario_roles WHERE id_usuario=$1',[user.id_usuario]); await pool.query('DELETE FROM usuarios WHERE id_usuario=$1',[user.id_usuario]); await pool.end(); });
  const base = `http://127.0.0.1:${(server.address() as {port:number}).port}/api/v1/auth`;
  async function call(path:string, body:unknown, token?:string) { const r = await fetch(base+path,{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:`Bearer ${token}`}:{})},body:JSON.stringify(body)}); return {status:r.status, data:await r.json()}; }
  function assertEquivalentAuthErrors(left: Awaited<ReturnType<typeof call>>, right: Awaited<ReturnType<typeof call>>) {
    assert.equal(left.status, right.status);
    const { requestId: leftRequestId, ...leftError } = left.data;
    const { requestId: rightRequestId, ...rightError } = right.data;
    assert.deepEqual(leftError, rightError);
    const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    assert.match(leftRequestId, requestIdPattern);
    assert.match(rightRequestId, requestIdPattern);
  }
  const absent = await call('/login',{codigo_usuario:'nobody',password:'incorrecta'});
  const wrong = await call('/login',{codigo_usuario:code,password:'incorrecta'});
  assertEquivalentAuthErrors(absent, wrong);
  await pool.query('UPDATE usuarios SET activo=false WHERE id_usuario=$1',[user.id_usuario]);
  const inactive = await call('/login',{codigo_usuario:code,password:'incorrecta'});
  assertEquivalentAuthErrors(inactive, absent);
  await pool.query('UPDATE usuarios SET activo=true WHERE id_usuario=$1',[user.id_usuario]);
  await pool.query('UPDATE usuarios SET intentos_fallidos=0 WHERE id_usuario=$1',[user.id_usuario]);
  const attempts = await Promise.all(Array.from({length:settings.AUTH_MAX_FAILED_ATTEMPTS+2}, () => call('/login',{codigo_usuario:code,password:'incorrecta'})));
  assert.ok(attempts.every((r) => [401,429].includes(r.status)));
  const locked = await pool.query('SELECT intentos_fallidos,bloqueado_hasta FROM usuarios WHERE id_usuario=$1',[user.id_usuario]);
  assert.ok(locked.rows[0].intentos_fallidos >= settings.AUTH_MAX_FAILED_ATTEMPTS); assert.ok(locked.rows[0].bloqueado_hasta);
  await pool.query("UPDATE usuarios SET intentos_fallidos=0,bloqueado_hasta=NULL,totp_activado=true,totp_secret='JBSWY3DPEHPK3PXP' WHERE id_usuario=$1",[user.id_usuario]);
  const ticket = createSessionToken();
  await pool.query("INSERT INTO sesiones_autenticacion(id_usuario,token_hash,fecha_expiracion) VALUES ($1,$2,NOW()+interval '5 minutes')",[user.id_usuario,ticket.tokenHash]);
  await Promise.all(Array.from({length:7}, () => call('/login/2fa',{mfa_ticket:ticket.token,code:'000000'})));
  const mfa = await pool.query('SELECT intentos_mfa,revocado FROM sesiones_autenticacion WHERE token_hash=$1',[ticket.tokenHash]);
  assert.equal(mfa.rows[0].intentos_mfa,5); assert.equal(mfa.rows[0].revocado,true);
  await pool.query('UPDATE usuarios SET intentos_mfa_fallidos=0,mfa_bloqueado_hasta=NULL WHERE id_usuario=$1',[user.id_usuario]);
  const login1 = await call('/login',{codigo_usuario:code,password:'Clave-segura-para-prueba-2026'});
  const login2 = await call('/login',{codigo_usuario:code,password:'Clave-segura-para-prueba-2026'});
  const login3 = await call('/login',{codigo_usuario:code,password:'Clave-segura-para-prueba-2026'});
  assert.equal(login1.status,200); assert.equal(login2.status,200); assert.equal(login3.status,200);
  const t1 = login1.data.mfa_ticket; const t2 = login2.data.mfa_ticket; const t3 = login3.data.mfa_ticket;
  assert.equal((await call('/login/2fa',{mfa_ticket:t1,code:'000000'})).status,401);
  assert.equal((await call('/login/2fa',{mfa_ticket:t1,code:'000000'})).status,401);
  assert.equal((await call('/login/2fa',{mfa_ticket:t2,code:'000000'})).status,401);
  assert.equal((await call('/login/2fa',{mfa_ticket:t2,code:'000000'})).status,401);
  assert.equal((await call('/login/2fa',{mfa_ticket:t3,code:'000000'})).status,429);
  const mfaLocked = await pool.query('SELECT intentos_mfa_fallidos,mfa_bloqueado_hasta FROM usuarios WHERE id_usuario=$1',[user.id_usuario]);
  assert.equal(mfaLocked.rows[0].intentos_mfa_fallidos,5); assert.ok(mfaLocked.rows[0].mfa_bloqueado_hasta);
  const activeTickets = await pool.query('SELECT count(*)::int AS c FROM sesiones_autenticacion WHERE id_usuario=$1 AND mfa_verificado=false AND revocado=false',[user.id_usuario]);
  assert.equal(activeTickets.rows[0].c,0);
  assert.equal((await call('/login',{codigo_usuario:code,password:'Clave-segura-para-prueba-2026'})).status,429);
  await pool.query("UPDATE usuarios SET mfa_bloqueado_hasta=NOW()-interval '1 minute' WHERE id_usuario=$1",[user.id_usuario]);
  const loginAfterExpiry = await call('/login',{codigo_usuario:code,password:'Clave-segura-para-prueba-2026'});
  assert.equal(loginAfterExpiry.status,200); assert.equal(loginAfterExpiry.data.requires_2fa,true);
  assert.equal((await call('/login/2fa',{mfa_ticket:t1,code:generateTotpCode('JBSWY3DPEHPK3PXP')})).status,401);
  assert.equal((await call('/login/2fa',{mfa_ticket:loginAfterExpiry.data.mfa_ticket,code:generateTotpCode('JBSWY3DPEHPK3PXP')})).status,200);
  const mfaReset = await pool.query('SELECT intentos_mfa_fallidos,mfa_bloqueado_hasta FROM usuarios WHERE id_usuario=$1',[user.id_usuario]);
  assert.equal(mfaReset.rows[0].intentos_mfa_fallidos,0); assert.equal(mfaReset.rows[0].mfa_bloqueado_hasta,null);
  const session = createSessionToken();
  await pool.query("INSERT INTO sesiones_autenticacion(id_usuario,token_hash,fecha_expiracion,mfa_verificado) VALUES ($1,$2,NOW()+interval '1 hour',true)",[user.id_usuario,session.tokenHash]);
  assert.equal((await call('/login/2fa',{mfa_ticket:session.token,code:'000000'})).status,401);
  assert.equal((await pool.query('SELECT intentos_mfa_fallidos FROM usuarios WHERE id_usuario=$1',[user.id_usuario])).rows[0].intentos_mfa_fallidos,0);
  assert.equal((await call('/change-password',{current_password:'Clave-segura-para-prueba-2026',new_password:'short'},session.token)).status,400);
  assert.equal((await fetch(base.replace('/auth','/admin/me'),{headers:{authorization:`Bearer ${session.token}`}})).status,403);
  assert.equal((await call('/2fa/setup',{},session.token)).status,403);
  assert.equal((await call('/2fa/setup',{password:'Clave-segura-para-prueba-2026'},session.token)).status,403);
  const other = createSessionToken();
  await pool.query("INSERT INTO sesiones_autenticacion(id_usuario,token_hash,fecha_expiracion,mfa_verificado) VALUES ($1,$2,NOW()+interval '1 hour',true)",[user.id_usuario,other.tokenHash]);
  const setup = await call('/2fa/setup',{password:'Clave-segura-para-prueba-2026',current_code:generateTotpCode('JBSWY3DPEHPK3PXP')},session.token);
  assert.equal(setup.status,200);
  assert.equal((await call('/2fa/verify-setup',{code:generateTotpCode(setup.data.secret)},session.token)).status,200);
  assert.equal((await pool.query('SELECT revocado FROM sesiones_autenticacion WHERE token_hash=$1',[other.tokenHash])).rows[0].revocado,true);
  assert.equal((await call('/forgot-password',{})).status,400);
  assert.equal((await call('/forgot-password',{codigo_usuario:code,email:`${code}@example.invalid`})).status,400);
  assert.equal((await call('/forgot-password',{codigo_usuario:'   '})).status,400);
  const existing = await call('/forgot-password',{codigo_usuario:code});
  const missingCode = `${code}-absent`;
  const missing = await call('/forgot-password',{codigo_usuario:missingCode});
  assert.equal(existing.status,missing.status); assert.deepEqual(existing.data,missing.data);
  assert.equal((await call('/forgot-password',{codigo_usuario:missingCode.toUpperCase()})).status,200);
  assert.equal((await call('/forgot-password',{codigo_usuario:missingCode.toLowerCase()})).status,200);
  assert.equal((await call('/forgot-password',{codigo_usuario:missingCode.toUpperCase()})).status,429);
  await pool.query("UPDATE sesiones_autenticacion SET ultima_actividad=NOW()-interval '29 minutes' WHERE token_hash=$1",[session.tokenHash]);
  const active = await fetch(base+'/me',{headers:{authorization:`Bearer ${session.token}`}}); assert.equal(active.status,200);
  const firstActivity = (await pool.query('SELECT ultima_actividad FROM sesiones_autenticacion WHERE token_hash=$1',[session.tokenHash])).rows[0].ultima_actividad;
  assert.equal((await fetch(base+'/me',{headers:{authorization:`Bearer ${session.token}`}})).status,200);
  const secondActivity = (await pool.query('SELECT ultima_actividad FROM sesiones_autenticacion WHERE token_hash=$1',[session.tokenHash])).rows[0].ultima_actividad;
  assert.equal(firstActivity.getTime(), secondActivity.getTime());
  await pool.query("UPDATE sesiones_autenticacion SET ultima_actividad=NOW()-interval '31 minutes' WHERE token_hash=$1",[session.tokenHash]);
  const expired = await fetch(base+'/me',{headers:{authorization:`Bearer ${session.token}`}}); assert.equal(expired.status,401);
  const responses = await Promise.all(Array.from({length:11},()=>call('/forgot-password',{codigo_usuario:'inexistente'}))); assert.ok(responses.some(r=>r.status===429));
});
