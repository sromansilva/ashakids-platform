import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const root = process.cwd();
const routesSrc = fs.readFileSync(
  path.join(root, 'backend/src/modules/incidencias/incidencias.routes.ts'),
  'utf8'
);
const serviceSrc = fs.readFileSync(
  path.join(root, 'backend/src/modules/incidencias/incidencias.service.ts'),
  'utf8'
);
const repoSrc = fs.readFileSync(
  path.join(root, 'backend/src/modules/incidencias/infrastructure/notas.repository.ts'),
  'utf8'
);

test('POST /api/v1/incidencias/:id/notas route validates id and delegates to responderNotaAdmin', () => {
  assert.match(routesSrc, /incidenciasRouter\.post\('\/:id\/notas'/);
  assert.match(routesSrc, /Number\.isSafeInteger\(id\)\s*\|\|\s*id\s*<\s*1/);
  assert.match(routesSrc, /incidenciasService\.responderNotaAdmin\(id,\s*req\.body\?\.contenido,\s*req\.user!\)/);
  assert.match(routesSrc, /res\.status\(201\)\.json\(nota\)/);
});

test('responderNotaAdmin enforces ADMIN role, authenticated id_usuario, contenido bounds, and escalated ticket', () => {
  assert.match(serviceSrc, /async responderNotaAdmin\(id: number, contenido: unknown, user: AuthenticatedUser\)/);
  assert.match(serviceSrc, /!esAdmin \|\| !Number\.isSafeInteger\(user\?\.id_usuario\) \|\| user\.id_usuario < 1/);
  assert.match(serviceSrc, /trimmed\.length < 1 \|\| trimmed\.length > 4000/);
  assert.match(serviceSrc, /r\.rol_solicitante !== 'SOPORTE_TECNICO' \|\| r\.area_destino !== 'ADMINISTRACION'/);
  assert.match(serviceSrc, /notasRepository\.agregar\(id, user\.id_usuario, trimmed, false\)/);
});

test('notasRepository labels Administración vs soporte replies and keeps internal notes hidden', () => {
  assert.match(repoSrc, /WHEN n\.interna THEN 'Nota interna de soporte'/);
  assert.match(repoSrc, /WHEN u\.rol = 'ADMIN' THEN 'Respuesta de Administración'/);
  assert.match(repoSrc, /ELSE 'Respuesta de soporte'/);
  assert.match(repoSrc, /\(\$2::boolean OR n\.interna = false\)/);
});
