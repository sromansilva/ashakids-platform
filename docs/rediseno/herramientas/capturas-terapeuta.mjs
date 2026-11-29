#!/usr/bin/env node
/**
 * Script de captura visual de referencia para el portal de Terapeuta (Fase 1 · PLAN.md §9 y Apéndice A).
 *
 * Uso (desde `frontend/` o desde la raíz del repositorio):
 *   node ../docs/rediseno/herramientas/capturas-terapeuta.mjs --out ../docs/rediseno/01-referencia/terapeuta/capturas
 *
 * Opciones:
 *   --out <carpeta>     Carpeta de salida para PNGs, indice.json e indice.md (obligatorio)
 *   --base <url>        URL base local (por defecto: http://127.0.0.1:5174; solo 127.0.0.1 o localhost)
 *   --rev <hash>        Hash corto de revisión Git (por defecto: git rev-parse --short HEAD)
 *   --only <filtro>     Filtro opcional de pantalla (id, ruta o variante; admite lista separada por comas)
 *   --sizes <lista>     Tamaños WxH separados por comas (por defecto: 1440x900,768x1024,390x844)
 */

import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import process from 'node:process';

const require = createRequire(new URL('../../../frontend/package.json', import.meta.url));
const { chromium } = require('@playwright/test');

const DEFAULT_BASE_URL = 'http://127.0.0.1:5174';
const DEFAULT_SIZES = ['1440x900', '768x1024', '390x844'];

const ACCOUNTS = {
  conDatos: {
    rol: 'TERAPEUTA',
    codigo_usuario: 't00001',
    password: 'DemoLocal2026!',
  },
  vacio: {
    rol: 'TERAPEUTA',
    codigo_usuario: 'T00002',
    password: 'DemoLocal2026!',
  },
};

const STATES = [
  {
    id: 'con-datos',
    etiqueta: 'Con datos',
    accountKey: 'conDatos',
    comoSeProdujo: 'Sesión autenticada con cuenta ficticia t00001 (datos de demostración locales)',
  },
  {
    id: 'vacio',
    etiqueta: 'Vacío',
    accountKey: 'vacio',
    comoSeProdujo: 'Cuenta ficticia sin datos asociados (T00002)',
  },
  {
    id: 'carga',
    etiqueta: 'Carga',
    accountKey: 'conDatos',
    comoSeProdujo: 'Intercepción de red (**/api/**, excluyendo /api/v1/auth/) con retardo de 15 s y captura a los 1,5 s',
  },
  {
    id: 'error',
    etiqueta: 'Error',
    accountKey: 'conDatos',
    comoSeProdujo: 'Intercepción de red (**/api/v1/**, excluyendo /auth/) devolviendo HTTP 500 JSON {"message":"Error simulado"}',
  },
  {
    id: 'foco',
    etiqueta: 'Foco de teclado',
    accountKey: 'conDatos',
    comoSeProdujo: 'Cuenta t00001 con datos tras pulsar Tab 6 veces',
  },
];

/**
 * Inventario de pantallas y variantes del rol Terapeuta.
 * Fácil de ampliar añadiendo objetos `{ id, ruta, variante, titulo, pasos }`.
 */
const SCREENS = [
  {
    id: 'inicio',
    ruta: '/terapeuta',
    variante: 'principal',
    titulo: 'Inicio (Panel operativo)',
    pasos: async () => {},
  },
  {
    id: 'sesion',
    ruta: '/terapeuta/sesion',
    variante: 'espacio-profesional',
    titulo: 'Espacio profesional',
    pasos: async () => {},
  },
  {
    id: 'agenda',
    ruta: '/terapeuta/agenda',
    variante: 'semana',
    titulo: 'Agenda (vista Semana)',
    pasos: async (page) => {
      const btn = page.getByRole('button', { name: 'Semana', exact: true });
      await btn.waitFor({ state: 'visible', timeout: 2500 });
      await btn.click();
    },
  },
  {
    id: 'agenda',
    ruta: '/terapeuta/agenda',
    variante: 'dia',
    titulo: 'Agenda (vista Día)',
    pasos: async (page) => {
      const btn = page.getByRole('button', { name: 'Día', exact: true });
      await btn.waitFor({ state: 'visible', timeout: 2500 });
      await btn.click();
    },
  },
  {
    id: 'pacientes',
    ruta: '/terapeuta/pacientes',
    variante: 'listado',
    titulo: 'Pacientes (listado)',
    pasos: async () => {},
  },
  {
    id: 'pacientes',
    ruta: '/terapeuta/pacientes',
    variante: 'expediente',
    titulo: 'Pacientes (primer expediente)',
    pasos: async (page) => {
      const btn = page.getByRole('button', { name: /Abrir expediente/i }).first();
      await btn.waitFor({ state: 'visible', timeout: 2000 });
      await btn.click();
      await page.getByRole('button', { name: /Volver a pacientes/i }).waitFor({ state: 'visible', timeout: 3000 });
    },
  },
  {
    id: 'reportes',
    ruta: '/terapeuta/reportes',
    variante: 'lista',
    titulo: 'Reportes (lista inicial)',
    pasos: async () => {},
  },
  {
    id: 'reportes',
    ruta: '/terapeuta/reportes',
    variante: 'seleccionado',
    titulo: 'Reportes (primer reporte o sesión por redactar)',
    pasos: async (page) => {
      const item = page.getByRole('button', { name: /^(Sesión|Reporte)\s*#\d+/i }).first();
      await item.waitFor({ state: 'visible', timeout: 2000 });
      await item.click();
    },
  },
  {
    id: 'mensajes',
    ruta: '/terapeuta/mensajes',
    variante: 'principal',
    titulo: 'Mensajes',
    pasos: async () => {},
  },
  {
    id: 'analiticas',
    ruta: '/terapeuta/analiticas',
    variante: 'principal',
    titulo: 'Analíticas',
    pasos: async () => {},
  },
  {
    id: 'datos-actividad',
    ruta: '/terapeuta/datos-actividad',
    variante: 'principal',
    titulo: 'Datos de actividad',
    pasos: async () => {},
  },
  {
    id: 'valoraciones',
    ruta: '/terapeuta/valoraciones',
    variante: 'principal',
    titulo: 'Valoraciones',
    pasos: async () => {},
  },
  {
    id: 'config',
    ruta: '/terapeuta/config',
    variante: 'principal',
    titulo: 'Configuración',
    pasos: async () => {},
  },
  {
    id: 'incidencias',
    ruta: '/terapeuta/incidencias',
    variante: 'principal',
    titulo: 'Incidencias',
    pasos: async () => {},
  },
  {
    id: 'notificaciones',
    ruta: '/terapeuta',
    variante: 'panel-abierto',
    titulo: 'Panel de notificaciones abierto (NotificationCenter)',
    pasos: async (page) => {
      const btn = page.getByRole('button', { name: /Notificaciones/i }).first();
      await btn.waitFor({ state: 'visible', timeout: 2000 });
      await btn.click();
      await page.getByRole('heading', { name: 'Notificaciones', exact: true }).waitFor({ state: 'visible', timeout: 2500 });
    },
  },
];

function printUsageAndExit(message) {
  if (message) {
    console.error(`Error: ${message}\n`);
  }
  console.error(
    [
      'Uso:',
      '  node capturas-terapeuta.mjs --out <carpeta> [--base http://127.0.0.1:5174] [--rev <hash>] [--only <filtro>] [--sizes 1440x900,768x1024,390x844]',
    ].join('\n'),
  );
  process.exit(1);
}

function parseArgs(argv) {
  const args = {
    out: '',
    base: DEFAULT_BASE_URL,
    rev: '',
    only: '',
    sizes: DEFAULT_SIZES.join(','),
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--help' || token === '-h') {
      printUsageAndExit('');
    }
    if (!token.startsWith('--')) {
      printUsageAndExit(`Argumento inesperado: ${token}`);
    }
    const eqIndex = token.indexOf('=');
    let key;
    let value;
    if (eqIndex !== -1) {
      key = token.slice(2, eqIndex);
      value = token.slice(eqIndex + 1);
    } else {
      key = token.slice(2);
      if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) {
        printUsageAndExit(`Falta el valor para --${key}`);
      }
      value = argv[++i];
    }

    if (key in args) {
      args[key] = value;
    } else {
      printUsageAndExit(`Opción desconocida: --${key}`);
    }
  }

  if (!args.out || !args.out.trim()) {
    printUsageAndExit('El argumento --out <carpeta> es obligatorio.');
  }

  return args;
}

function validateLocalBaseUrl(rawBase) {
  let parsed;
  try {
    parsed = new URL(rawBase);
  } catch {
    throw new Error(`URL inválida en --base: "${rawBase}".`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Protocolo no permitido en --base: "${parsed.protocol}". Usa http o https.`);
  }
  const hostname = parsed.hostname.toLowerCase();
  if (hostname !== '127.0.0.1' && hostname !== 'localhost') {
    throw new Error(
      `Seguridad: --base debe usar únicamente 127.0.0.1 o localhost (recibido: "${parsed.hostname}"). Abortando.`,
    );
  }
  return parsed.origin;
}

function parseSizes(rawSizes) {
  const parts = rawSizes
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!parts.length) {
    throw new Error('Debes indicar al menos un tamaño válido en --sizes.');
  }
  return parts.map((label) => {
    const match = /^(\d+)x(\d+)$/i.exec(label);
    if (!match) {
      throw new Error(`Formato de tamaño inválido "${label}". Usa <ancho>x<alto>, por ejemplo 1440x900.`);
    }
    const width = Number(match[1]);
    const height = Number(match[2]);
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
      throw new Error(`Dimensiones inválidas en tamaño "${label}".`);
    }
    return {
      label: `${width}x${height}`,
      width,
      height,
      deviceLabel: describeDevice(width, height),
    };
  });
}

function describeDevice(width, height) {
  if (width >= 1200) return `Escritorio (${width}×${height})`;
  if (width >= 700) return `Tablet (${width}×${height})`;
  return `Móvil (${width}×${height})`;
}

function filterScreens(screens, rawOnly) {
  if (!rawOnly || !rawOnly.trim()) return screens;
  const needles = rawOnly
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const selected = screens.filter((screen) => {
    const haystack = [
      screen.id,
      screen.variante,
      `${screen.id}__${screen.variante}`,
      screen.ruta,
      screen.titulo,
    ]
      .join(' ')
      .toLowerCase();
    return needles.some((needle) => haystack.includes(needle));
  });
  if (!selected.length) {
    const available = screens.map((s) => `${s.id} (${s.variante})`).join(', ');
    throw new Error(`--only "${rawOnly}" no coincide con ninguna pantalla. Disponibles: ${available}`);
  }
  return selected;
}

function getGitInfo(explicitRev) {
  let rev = explicitRev ? explicitRev.trim() : '';
  let branch = '';
  try {
    if (!rev) {
      rev = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
    }
  } catch {
    rev = rev || 'sin-rev';
  }
  try {
    branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    branch = 'desconocida';
  }
  const safeRev = rev.replace(/[^a-zA-Z0-9_-]/g, '') || 'sin-rev';
  return {
    rev: safeRev,
    branch,
    revisionLabel: `${safeRev}${branch ? ` (${branch})` : ''}`,
  };
}

async function launchChromium() {
  const preferredChannel = process.env.PLAYWRIGHT_CHANNEL || undefined;
  try {
    const browser = await chromium.launch({ headless: true, channel: preferredChannel });
    return { browser, channelLabel: preferredChannel || 'chromium' };
  } catch (firstErr) {
    if (!preferredChannel && process.platform === 'win32') {
      try {
        const browser = await chromium.launch({ headless: true, channel: 'msedge' });
        return { browser, channelLabel: 'msedge' };
      } catch {
        throw firstErr;
      }
    }
    throw firstErr;
  }
}

async function authenticateAccount(browser, baseUrl, account, globalAvisos) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const warnings = [];
  let statusNote = 'OK';

  const recordNotice = (msg) => {
    warnings.push(msg);
    globalAvisos.push({
      ambito: `auth:${account.codigo_usuario}`,
      archivo: null,
      ruta: '/login',
      tamano: '-',
      estado: '-',
      mensaje: msg,
    });
    console.warn(`[AVISO auth ${account.codigo_usuario}] ${msg}`);
  };

  try {
    let loginData = null;
    let apiStatus = 0;

    try {
      const response = await context.request.post(`${baseUrl}/api/v1/auth/login`, {
        data: {
          codigo_usuario: account.codigo_usuario,
          password: account.password,
        },
        timeout: 15000,
      });
      apiStatus = response.status();
      loginData = await response.json().catch(() => null);
    } catch (err) {
      recordNotice(`Error de red al autenticar por API (${account.codigo_usuario}): ${err.message}`);
    }

    if (loginData?.requires_2fa) {
      statusNote = '2FA requerido';
      recordNotice(
        `La cuenta ${account.codigo_usuario} devolvió verificación en dos pasos (requires_2fa=true). No es posible completar 2FA automáticamente; se continúa con el estado disponible.`,
      );
    } else if (loginData?.user?.password_change_required) {
      statusNote = 'Cambio de contraseña obligatorio';
      recordNotice(
        `La cuenta ${account.codigo_usuario} requiere cambio de contraseña obligatorio (password_change_required=true). Las rutas protegidas mostrarán la pantalla de activación.`,
      );
    } else if (apiStatus >= 400 || apiStatus === 0) {
      // Fallback por UI en caso la sesión requiera interacción web o el login API haya fallado
      recordNotice(
        `Login por API devolvió estado ${apiStatus || 'sin respuesta'} para ${account.codigo_usuario}. Intentando respaldo por interfaz /login.`,
      );
      try {
        await page.goto(`${baseUrl}/login`, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await page.getByLabel('Código de usuario').fill(account.codigo_usuario);
        await page.getByLabel('Contraseña', { exact: true }).fill(account.password);
        await page.getByRole('button', { name: /Iniciar sesión/i }).click();
        await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});

        const twoFactorHeading = page.getByRole('heading', { name: /Verificación en dos pasos/i });
        if (await twoFactorHeading.isVisible().catch(() => false)) {
          statusNote = '2FA requerido';
          recordNotice(`La interfaz de login solicitó 2FA para ${account.codigo_usuario}. Se continúa con lo disponible.`);
        } else if (page.url().includes('/crear-contrasena') || await page.getByText(/activar|cambiar.*contraseña/i).first().isVisible().catch(() => false)) {
          statusNote = 'Cambio de contraseña obligatorio';
          recordNotice(`La interfaz de login mostró cambio de contraseña obligatorio para ${account.codigo_usuario}.`);
        }
      } catch (uiErr) {
        statusNote = 'Fallo de autenticación';
        recordNotice(`Tampoco se pudo completar el login por interfaz para ${account.codigo_usuario}: ${uiErr.message}`);
      }
    }

    // Confirmar que la cookie HttpOnly quedó activa en el contexto
    const meRes = await context.request.get(`${baseUrl}/api/v1/auth/me`, { timeout: 10000 }).catch(() => null);
    if (meRes && meRes.ok()) {
      const meData = await meRes.json().catch(() => null);
      if (meData?.password_change_required && statusNote === 'OK') {
        statusNote = 'Cambio de contraseña obligatorio';
        recordNotice(
          `GET /auth/me indica password_change_required=true para ${account.codigo_usuario}. Se continúa con lo disponible.`,
        );
      }
      if (meData?.rol && meData.rol !== account.rol) {
        recordNotice(`Rol inesperado para ${account.codigo_usuario}: ${meData.rol} (esperado ${account.rol}).`);
      }
    } else if (statusNote === 'OK') {
      recordNotice(
        `No se pudo verificar sesión activa en GET /api/v1/auth/me para ${account.codigo_usuario} (HTTP ${meRes?.status() ?? 'sin respuesta'}).`,
      );
    }

    const storageState = await context.storageState();
    return { storageState, statusNote, warnings };
  } finally {
    await page.close().catch(() => {});
    await context.close().catch(() => {});
  }
}

async function waitForNetworkIdleSafe(page, timeout = 8000) {
  await page.waitForLoadState('networkidle', { timeout }).catch(() => {});
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForTimeout(150);
}

async function setupDelayedApiForCarga(page, delayMs = 15000) {
  let cleanedUp = false;
  const timers = new Set();
  const finishers = new Set();

  await page.route('**/api/**', async (route) => {
    let pathname = '';
    try {
      pathname = new URL(route.request().url()).pathname;
    } catch {
      await route.continue().catch(() => {});
      return;
    }

    // Mantener /api/v1/auth/ sin retardo para que RouteAccess monte la vista real y sus datos queden en carga.
    if (pathname.startsWith('/api/v1/auth/') || pathname.includes('/auth/')) {
      await route.continue().catch(() => {});
      return;
    }

    await new Promise((resolve) => {
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        timers.delete(timer);
        finishers.delete(finish);
        resolve();
      };
      const timer = setTimeout(finish, delayMs);
      timers.add(timer);
      finishers.add(finish);
    });

    if (cleanedUp) {
      await route.abort('aborted').catch(() => {});
    } else {
      await route.continue().catch(() => {});
    }
  });

  return async () => {
    cleanedUp = true;
    for (const finish of Array.from(finishers)) {
      finish();
    }
    for (const timer of Array.from(timers)) {
      clearTimeout(timer);
    }
    timers.clear();
    finishers.clear();
    await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
  };
}

async function setupSimulatedError500(page) {
  await page.route('**/api/v1/**', async (route) => {
    const reqUrl = route.request().url();
    if (reqUrl.includes('/auth/')) {
      await route.continue().catch(() => {});
      return;
    }
    await route
      .fulfill({
        status: 500,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify({ message: 'Error simulado' }),
      })
      .catch(() => {});
  });

  return async () => {
    await page.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
  };
}

function escapeMd(value) {
  return String(value ?? '')
    .replace(/\r?\n/g, ' ')
    .replace(/\|/g, '\\|')
    .trim();
}

function buildMarkdownReport(meta, captures, globalAvisos) {
  const lines = [
    '# Índice de capturas de referencia — Terapeuta',
    '',
    `- **Fecha de generación:** ${meta.generado_en}`,
    `- **Entorno:** ${meta.entorno} (${meta.url_base})`,
    `- **Revisión:** ${meta.revision_etiqueta}`,
    `- **Navegador:** ${meta.navegador}`,
    `- **Capturas generadas:** ${captures.length}`,
    `- **Avisos registrados:** ${globalAvisos.length}`,
    '- **Datos reales:** No',
    '',
    '## Tabla de capturas (Apéndice A)',
    '',
    '| Archivo | Rol y cuenta ficticia | Ruta | Pantalla y variante | Tamaño | Estado | Cómo se produjo el estado | Revisión del código | Entorno | Fecha y navegador | Diferencias con el desplegado | Datos reales |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ];

  for (const row of captures) {
    const fileCell = `[${escapeMd(row.archivo)}](./${encodeURI(row.archivo)})`;
    lines.push(
      `| ${fileCell} | ${escapeMd(`${row.rol} (${row.cuenta_ficticia})`)} | ${escapeMd(row.ruta)} | ${escapeMd(row.pantalla_y_variante)} | ${escapeMd(row.dispositivo_emulado)} | ${escapeMd(row.estado_etiqueta)} | ${escapeMd(row.como_se_produjo)} | ${escapeMd(row.revision)} | ${escapeMd(row.entorno)} | ${escapeMd(`${row.fecha} · ${row.navegador}`)} | ${escapeMd(row.diferencias_desplegado)} | ${escapeMd(row.datos_reales)} |`,
    );
  }

  lines.push('', '## Avisos (pasos que fallaron o incidencias)', '');
  if (!globalAvisos.length) {
    lines.push('Ninguno.');
  } else {
    for (const aviso of globalAvisos) {
      const target = aviso.archivo
        ? `\`${aviso.archivo}\``
        : `${aviso.ambito || aviso.ruta} (${aviso.tamano} · ${aviso.estado})`;
      lines.push(`- **${target}**: ${aviso.mensaje}`);
    }
  }
  lines.push('');

  return lines.join('\n');
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  let baseUrl;
  let sizes;
  let screens;

  try {
    baseUrl = validateLocalBaseUrl(args.base);
    sizes = parseSizes(args.sizes);
    screens = filterScreens(SCREENS, args.only);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  const outDir = path.resolve(process.cwd(), args.out);
  await mkdir(outDir, { recursive: true });

  const gitInfo = getGitInfo(args.rev);
  const { browser, channelLabel } = await launchChromium();
  const browserVersion = `${channelLabel} ${browser.version()}`.trim();
  const globalAvisos = [];
  const captures = [];

  try {
    console.log(`Iniciando capturas de Terapeuta en ${baseUrl}`);
    console.log(`Salida: ${outDir}`);
    console.log(`Revisión: ${gitInfo.revisionLabel} | Navegador: ${browserVersion}`);
    console.log(`Pantallas: ${screens.length} | Tamaños: ${sizes.map((s) => s.label).join(', ')} | Estados: ${STATES.length}`);

    const authStates = {
      conDatos: await authenticateAccount(browser, baseUrl, ACCOUNTS.conDatos, globalAvisos),
      vacio: await authenticateAccount(browser, baseUrl, ACCOUNTS.vacio, globalAvisos),
    };

    for (const size of sizes) {
      for (const state of STATES) {
        const account = ACCOUNTS[state.accountKey];
        const authInfo = authStates[state.accountKey];
        const context = await browser.newContext({
          viewport: { width: size.width, height: size.height },
          storageState: authInfo.storageState,
        });

        try {
          for (const screen of screens) {
            const filename = `terapeuta__${screen.id}__${screen.variante}__${size.label}__${state.id}__${gitInfo.rev}.png`;
            const outPath = path.join(outDir, filename);
            const targetUrl = `${baseUrl}${screen.ruta}`;
            const page = await context.newPage();
            const screenAvisos = [];
            let cleanupRoute = async () => {};

            const addAviso = (mensaje) => {
              screenAvisos.push(mensaje);
              globalAvisos.push({
                ambito: `${screen.id}:${screen.variante}`,
                archivo: filename,
                ruta: screen.ruta,
                tamano: size.label,
                estado: state.id,
                mensaje,
              });
              console.warn(`[AVISO ${filename}] ${mensaje}`);
            };

            try {
              page.setDefaultTimeout(5000);

              if (state.id === 'carga') {
                cleanupRoute = await setupDelayedApiForCarga(page, 15000);
              } else if (state.id === 'error') {
                cleanupRoute = await setupSimulatedError500(page);
              }

              try {
                await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
              } catch (navErr) {
                addAviso(`Error al navegar a ${targetUrl}: ${navErr.message}`);
              }

              if (state.id === 'carga') {
                await page.waitForTimeout(1500);
              } else {
                await waitForNetworkIdleSafe(page, 8000);
              }

              try {
                await screen.pasos(page, { state: state.id, size: size.label });
                if (state.id !== 'carga') {
                  await waitForNetworkIdleSafe(page, 3000);
                }
              } catch (stepErr) {
                addAviso(`Paso fallido en ${screen.titulo}: ${stepErr.message}`);
              }

              if (state.id === 'foco') {
                try {
                  for (let tabIdx = 0; tabIdx < 6; tabIdx += 1) {
                    await page.keyboard.press('Tab');
                  }
                  await page.waitForTimeout(150);
                } catch (focusErr) {
                  addAviso(`Error al aplicar Tab x6: ${focusErr.message}`);
                }
              }

              let captureOk = true;
              try {
                await page.screenshot({ path: outPath, fullPage: true });
              } catch (shotErr) {
                captureOk = false;
                addAviso(`Error al guardar captura: ${shotErr.message}`);
              }

              const fecha = new Date().toISOString();
              captures.push({
                archivo: filename,
                rol: account.rol,
                cuenta_ficticia: account.codigo_usuario,
                ruta: screen.ruta,
                pantalla_id: screen.id,
                variante: screen.variante,
                pantalla_y_variante: screen.titulo,
                tamano: size.label,
                dispositivo_emulado: size.deviceLabel,
                estado: state.id,
                estado_etiqueta: state.etiqueta,
                como_se_produjo: state.comoSeProdujo,
                revision: gitInfo.revisionLabel,
                entorno: `Local (${baseUrl})`,
                fecha,
                navegador: browserVersion,
                diferencias_desplegado: 'No verificado (solo entorno local)',
                datos_reales: 'No',
                ok: captureOk,
                avisos: screenAvisos,
              });

              console.log(
                `${captureOk ? 'OK' : 'WARN'} ${filename}${screenAvisos.length ? ` (${screenAvisos.length} aviso(s))` : ''}`,
              );
            } finally {
              await cleanupRoute();
              await page.close().catch(() => {});
            }
          }
        } finally {
          await context.close().catch(() => {});
        }
      }
    }
  } finally {
    await browser.close().catch(() => {});
  }

  const meta = {
    generado_en: new Date().toISOString(),
    entorno: 'Local',
    url_base: baseUrl,
    revision: gitInfo.rev,
    rama: gitInfo.branch,
    revision_etiqueta: gitInfo.revisionLabel,
    navegador: browserVersion,
    datos_reales: 'No',
    total_capturas: captures.length,
    total_avisos: globalAvisos.length,
  };

  const jsonPath = path.join(outDir, 'indice.json');
  const mdPath = path.join(outDir, 'indice.md');

  await writeFile(
    jsonPath,
    `${JSON.stringify({ ...meta, capturas: captures, avisos: globalAvisos }, null, 2)}\n`,
    'utf8',
  );
  await writeFile(mdPath, buildMarkdownReport(meta, captures, globalAvisos), 'utf8');

  console.log(`Listo: ${captures.length} capturas registradas en ${jsonPath} y ${mdPath} (${globalAvisos.length} avisos).`);
}

run().catch((err) => {
  console.error(`Error fatal: ${err.stack || err.message}`);
  process.exit(1);
});
