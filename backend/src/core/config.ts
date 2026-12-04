import dotenv from 'dotenv';
import path from 'node:path';
import { z } from 'zod';

const defaultEnvPath = process.env.LOCALAPPDATA
  ? path.join(process.env.LOCALAPPDATA, 'AshaKids', 'backend.env')
  : '.env';

if (process.env.ASHAKIDS_ENV_FILE) {
  dotenv.config({ path: process.env.ASHAKIDS_ENV_FILE });
} else {
  dotenv.config({ path: defaultEnvPath });
  dotenv.config(); // fallback standard local .env
}

const envSchema = z.object({
  PORT: z.string().default('8000').transform((v) => {
    const p = parseInt(v, 10);
    return isNaN(p) ? 8000 : p;
  }),
  HOST: z.string().default('0.0.0.0'),
  ENVIRONMENT: z.enum(['development', 'production', 'test']).default('development'),
  // Explicit opt-in for inspecting a deployed database without migrations or writes.
  DEVELOPMENT_READ_ONLY: z.string().default('false').transform((value) => value === 'true'),
  // Connect to an already prepared database without migrations, demo seeds or background jobs.
  DEVELOPMENT_SKIP_BOOTSTRAP: z.string().default('false').transform((value) => value === 'true'),
  PROJECT_NAME: z.string().default('ASHAKids REST API'),
  VERSION: z.string().default('1.0.0'),
  API_V1_PREFIX: z.string().default('/api/v1'),
  DB_HOST: z.string().default('127.0.0.1'),
  DB_PORT: z.string().default('5432').transform((v) => parseInt(v, 10) || 5432),
  DB_NAME: z.string().default('ashakids'),
  DB_USER: z.string().default('postgres'),
  DB_PASSWORD: z.string().default('1234'),
  DB_SSL_ENABLED: z.string().optional().default('false').transform((v) => v === 'true'),
  SESSION_COOKIE_NAME: z.string().default('ashakids_session'),
  SESSION_TTL_HOURS: z.string().regex(/^\d+$/, 'debe ser un número entero').default('3').transform((v) => parseInt(v, 10)),
  AUTH_MAX_FAILED_ATTEMPTS: z.string().regex(/^\d+$/, 'debe ser un número entero').default('10').transform((v) => parseInt(v, 10)),
  AUTH_LOCKOUT_MINUTES: z.string().regex(/^\d+$/, 'debe ser un número entero').default('5').transform((v) => parseInt(v, 10)),
  GEMINI_API_KEY: z.string().default(''),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash-lite'),
  CHATBOT_AI_ENABLED: z.string().default('false').transform((v) => v === 'true'),
  GEMINI_TIMEOUT_MS: z.string().regex(/^[1-9]\d*$/).default('8000').transform((v) => Number(v)),
  ML_SERVICE_URL: z.string().default('http://127.0.0.1:8001'),
  ML_SERVICE_ENABLED: z.string().optional().default('true').transform((v) => v === 'true'),
  MEET_ENABLED: z.string().optional().default('true').transform((v) => v === 'true'),
  SESSION_TEST_MODE_ENABLED: z.string().optional().default('false').transform((v) => v === 'true'),
  GOOGLE_CALENDAR_ENABLED: z.string().optional().default('true').transform((v) => v === 'true'),
  GMAIL_ENABLED: z.string().optional().default('false').transform((v) => v === 'true'),
  GMAIL_CLIENT_ID: z.string().optional().default(''),
  GMAIL_CLIENT_SECRET: z.string().optional().default(''),
  GMAIL_REFRESH_TOKEN: z.string().optional().default(''),
  GMAIL_SENDER_EMAIL: z.string().optional().default(''),
  GMAIL_SENDER_NAME: z.string().optional().default('Ashakids'),
  DECOLECTA_TOKEN: z.string().optional().default(''),
  DECOLECTA_API_URL: z.string().optional().default('https://api.decolecta.com'),
  WHATSAPP_ENABLED: z.string().optional().default('false').transform((v) => v === 'true'),
  WHATSAPP_ACCESS_TOKEN: z.string().optional().default(''),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional().default(''),
  WHATSAPP_APP_SECRET: z.string().optional().default(''),
  WHATSAPP_VERIFY_TOKEN: z.string().optional().default(''),
  WHATSAPP_API_VERSION: z.string().optional().default('v23.0'),
  WHATSAPP_TEMPLATE_ACTIVACION: z.string().optional().default(''),
  WHATSAPP_TEMPLATE_LANG: z.string().optional().default('es'),
  WHATSAPP_RETENTION_DAYS: z.string().regex(/^\d+$/, 'debe ser un número entero').default('30').transform((v) => parseInt(v, 10)),
  PUBLIC_ORIGIN: z.string().optional().default('https://ashakids.life'),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174')
    .transform((val) => val.split(',').map((s) => s.trim())),
}).superRefine((env, ctx) => {
  if (env.ENVIRONMENT !== 'production') return;

  if (env.SESSION_TEST_MODE_ENABLED) {
    ctx.addIssue({ code: 'custom', path: ['SESSION_TEST_MODE_ENABLED'], message: 'el modo prueba de sesiones no puede activarse en producción' });
  }

  for (const key of ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'CORS_ORIGINS'] as const) {
    if (!process.env[key]?.trim()) {
      ctx.addIssue({ code: 'custom', path: [key], message: `es obligatorio cuando ENVIRONMENT=production` });
    }
  }
  if (env.DB_USER === 'postgres') {
    ctx.addIssue({ code: 'custom', path: ['DB_USER'], message: 'usa un usuario de aplicación sin privilegios de superusuario' });
  }
  if (env.DB_PASSWORD.length < 20) {
    ctx.addIssue({ code: 'custom', path: ['DB_PASSWORD'], message: 'debe tener al menos 20 caracteres en producción' });
  }
  if (env.DB_PASSWORD.startsWith('REPLACE_WITH_')) {
    ctx.addIssue({ code: 'custom', path: ['DB_PASSWORD'], message: 'reemplaza el valor de ejemplo antes de desplegar' });
  }
  if (env.CORS_ORIGINS.length === 0 || env.CORS_ORIGINS.some((origin) => !origin.startsWith('https://'))) {
    ctx.addIssue({ code: 'custom', path: ['CORS_ORIGINS'], message: 'solo se permiten orígenes HTTPS en producción' });
  }
  if (env.SESSION_TTL_HOURS < 1 || env.SESSION_TTL_HOURS > 168) {
    ctx.addIssue({ code: 'custom', path: ['SESSION_TTL_HOURS'], message: 'debe estar entre 1 y 168 horas' });
  }
  if (env.AUTH_MAX_FAILED_ATTEMPTS < 1 || env.AUTH_MAX_FAILED_ATTEMPTS > 50) {
    ctx.addIssue({ code: 'custom', path: ['AUTH_MAX_FAILED_ATTEMPTS'], message: 'debe estar entre 1 y 50 intentos' });
  }
  if (env.AUTH_LOCKOUT_MINUTES < 1 || env.AUTH_LOCKOUT_MINUTES > 1440) {
    ctx.addIssue({ code: 'custom', path: ['AUTH_LOCKOUT_MINUTES'], message: 'debe estar entre 1 y 1440 minutos' });
  }
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid backend environment variables: ${details}`);
}

if (parsed.data.CHATBOT_AI_ENABLED && !parsed.data.GEMINI_API_KEY.trim()) {
  console.warn('CHATBOT_AI_ENABLED está activo, pero falta GEMINI_API_KEY; IA desactivada.');
  parsed.data.CHATBOT_AI_ENABLED = false;
}

export const settings = parsed.data;
