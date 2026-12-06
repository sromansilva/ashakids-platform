import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { settings } from './core/config.js';
import { inspectDatabaseReadiness } from './core/database-readiness.js';
import { securityHeaders } from './core/middleware/security.middleware.js';
import { requestContextMiddleware } from './core/middleware/request-context.middleware.js';
import { rateLimit } from './core/middleware/rate-limit.js';
import { optionalAuthenticate } from './core/middleware/auth.middleware.js';
import { restrictSupportAccess } from './core/middleware/support-access.middleware.js';
import { soporteRouter } from './modules/soporte/routes/soporte.routes.js';
import { errorHandler, notFoundHandler } from './core/middleware/error.middleware.js';

// Modular Routers
import { authRouter } from './modules/auth/routes/auth.routes.js';
import { adminRouter } from './modules/admin/routes/admin.routes.js';
import { terapeutaRouter } from './modules/terapeuta/routes/terapeuta.routes.js';
import { padreRouter } from './modules/padre/routes/padre.routes.js';
import { pacientesRouter } from './modules/pacientes/routes/pacientes.routes.js';
import { citasRouter } from './modules/citas/citas.routes.js';
import { sesionesRouter } from './modules/sesiones/sesiones.routes.js';
import { usuariosRouter } from './modules/usuarios/usuarios.routes.js';
import { tratamientosRouter } from './modules/tratamientos/tratamientos.routes.js';
import { notificacionesRouter } from './modules/notificaciones/notificaciones.routes.js';
import { conversacionesRouter } from './modules/conversaciones/conversaciones.routes.js';
import { incidenciasRouter } from './modules/incidencias/incidencias.routes.js';
import { juegosRouter } from './modules/juegos/juegos.routes.js';
import { educacionRouter } from './modules/educacion/educacion.routes.js';
import { valoracionesRouter } from './modules/valoraciones/valoraciones.routes.js';
import { newsletterRouter } from './modules/newsletter/newsletter.routes.js';
import { identidadRouter } from './modules/identidad/identidad.routes.js';
import { whatsappRouter } from './modules/whatsapp/whatsapp.routes.js';
import { asistenteRouter } from './modules/asistente/routes/asistente.routes.js';
import { appointmentReminderScheduler } from './modules/notificaciones/recordatorios.scheduler.js';
import { whatsAppRetentionScheduler } from './modules/whatsapp/whatsapp.scheduler.js';

// Legacy Module Routers for backward compatibility
import { agendaRouter } from './modules/agenda/routes/agenda.routes.js';
import { clinicaRouter } from './modules/clinica/routes/clinica.routes.js';
import { comunicacionRouter } from './modules/comunicacion/routes/comunicacion.routes.js';
import { mundoAshaRouter } from './modules/mundo_asha/routes/mundo_asha.routes.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', settings.ENVIRONMENT === 'production' ? 1 : false);
  const frontendDistPath =
    process.env.FRONTEND_DIST_DIR || path.resolve(process.cwd(), '../frontend-dist');
  const frontendIndexPath = path.join(frontendDistPath, 'index.html');
  const servesFrontend = existsSync(frontendIndexPath);

  // Basic security and parsing middlewares
  app.use(requestContextMiddleware);
  app.use(securityHeaders);
  app.use(
    cors({
      origin: settings.CORS_ORIGINS,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-Id', 'x-mock-role'],
      exposedHeaders: ['X-Total-Count', 'X-Request-Id'],
    })
  );
  app.use(cookieParser());
  // El webhook de WhatsApp necesita el cuerpo CRUDO para validar la firma HMAC de Meta.
  app.use(`${settings.API_V1_PREFIX}/whatsapp/webhook`, express.raw({ type: 'application/json', limit: '1mb' }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Protección CSRF para métodos que modifican estado en /api/v1
  app.use((req, res, next) => {
    const urlPath = req.originalUrl?.split('?')[0] || req.path;
    if (!urlPath.startsWith(settings.API_V1_PREFIX)) {
      return next();
    }
    if (urlPath === `${settings.API_V1_PREFIX}/whatsapp/webhook`) {
      return next();
    }
    const modifyingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
    if (!modifyingMethods.includes(req.method)) {
      return next();
    }

    const rawOrigin = req.headers['origin'];
    const rawReferer = req.headers['referer'];
    const originHeader = Array.isArray(rawOrigin) ? rawOrigin[0] : rawOrigin;
    const refererHeader = Array.isArray(rawReferer) ? rawReferer[0] : rawReferer;

    let sourceOrigin: string | undefined;
    if (typeof originHeader === 'string' && originHeader.trim()) {
      sourceOrigin = originHeader.trim();
    } else if (typeof refererHeader === 'string' && refererHeader.trim()) {
      try {
        sourceOrigin = new URL(refererHeader).origin;
      } catch {
        sourceOrigin = refererHeader.trim();
      }
    }

    if (!sourceOrigin) {
      const sessionCookie = req.cookies?.[settings.SESSION_COOKIE_NAME];
      const authorization = req.headers.authorization;
      const bearerToken = authorization?.startsWith('Bearer ')
        ? authorization.slice('Bearer '.length).trim()
        : '';

      if (sessionCookie && !bearerToken) {
        res.status(403).json({ detail: 'Se requiere un origen permitido para esta sesión.', error: 'Origen requerido.' });
        return;
      }
      return next();
    }

    if (!settings.CORS_ORIGINS.includes(sourceOrigin)) {
      res.status(403).json({ detail: 'Origen no permitido.', error: 'Origen no permitido.' });
      return;
    }

    next();
  });
  if (settings.DEVELOPMENT_READ_ONLY) {
    app.use((req, res, next) => {
      if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        res.status(503).json({ error: 'Entorno de solo lectura: las operaciones de escritura están deshabilitadas.' });
        return;
      }
      next();
    });
  }

  if (servesFrontend) {
    app.use(express.static(frontendDistPath));
  }

  // Root & Health check
  app.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      service: settings.PROJECT_NAME,
      version: settings.VERSION,
      environment: settings.ENVIRONMENT,
    });
  });

  app.get(`${settings.API_V1_PREFIX}/health`, (_req, res) => {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // System Readiness Check
  app.get('/health/ready', async (_req, res) => {
    const production = settings.ENVIRONMENT === 'production';
    const appointmentReminders = appointmentReminderScheduler.getReadinessStatus();
    const whatsapp = whatsAppRetentionScheduler.getReadinessStatus();
    const isRunningSuccessfully = (state: { enabled: boolean; healthy: boolean | null }) =>
      state.enabled && state.healthy === true;
    const schedulersReady = !production || (
      isRunningSuccessfully(appointmentReminders) &&
      isRunningSuccessfully(whatsapp.retention) &&
      (!settings.WHATSAPP_ENABLED || isRunningSuccessfully(whatsapp.delivery))
    );

    const database = await inspectDatabaseReadiness();
    const ready = database.databaseConnected && database.schemaReady && schedulersReady;
    const response = {
      status: ready ? 'ready' : 'unready',
      database: database.databaseConnected ? 'connected' : 'unavailable',
      schema: database.databaseConnected ? (database.schemaReady ? 'ready' : 'incomplete') : 'unknown',
      schedulers: {
        required: production,
        ready: schedulersReady,
        appointmentReminders,
        whatsappRetention: whatsapp.retention,
        whatsappDelivery: whatsapp.delivery,
      },
    };

    if (ready) {
      res.json(response);
      return;
    }
    res.status(503).json({ ...response, error: 'Servicio no disponible' });
  });

  // Mount Standard REST Routers (Catalog Specification)
  app.use(settings.API_V1_PREFIX, optionalAuthenticate, restrictSupportAccess);
  app.post(`${settings.API_V1_PREFIX}/newsletter/suscripciones`, rateLimit(20, 15 * 60_000)); app.post(`${settings.API_V1_PREFIX}/educacion/voz/transcribir`, rateLimit(20, 15 * 60_000));
  app.use(`${settings.API_V1_PREFIX}/soporte`, soporteRouter);
  app.use(`${settings.API_V1_PREFIX}/asistente`, asistenteRouter);
  app.use(`${settings.API_V1_PREFIX}/auth`, authRouter);
  app.use(`${settings.API_V1_PREFIX}/admin`, adminRouter);
  app.use(`${settings.API_V1_PREFIX}/terapeutas`, terapeutaRouter);
  app.use(`${settings.API_V1_PREFIX}/padres`, padreRouter);
  app.use(`${settings.API_V1_PREFIX}/pacientes`, pacientesRouter);
  app.use(`${settings.API_V1_PREFIX}/citas`, citasRouter);
  app.use(`${settings.API_V1_PREFIX}/sesiones`, sesionesRouter);
  app.use(`${settings.API_V1_PREFIX}/usuarios`, usuariosRouter);
  app.use(`${settings.API_V1_PREFIX}/tratamientos`, tratamientosRouter);
  app.use(`${settings.API_V1_PREFIX}/notificaciones`, notificacionesRouter);
  app.use(`${settings.API_V1_PREFIX}/conversaciones`, conversacionesRouter);
  app.use(`${settings.API_V1_PREFIX}/incidencias`, incidenciasRouter);
  app.use(`${settings.API_V1_PREFIX}/juegos`, juegosRouter);
  app.use(`${settings.API_V1_PREFIX}/educacion`, educacionRouter);
  app.use(`${settings.API_V1_PREFIX}/valoraciones`, valoracionesRouter);
  app.use(`${settings.API_V1_PREFIX}/newsletter`, newsletterRouter);
  app.use(`${settings.API_V1_PREFIX}/identidad`, identidadRouter);
  app.use(`${settings.API_V1_PREFIX}/whatsapp`, whatsappRouter);

  // Backward compatibility alias mounts
  app.use(`${settings.API_V1_PREFIX}/agenda`, agendaRouter);
  app.use(`${settings.API_V1_PREFIX}/clinica`, clinicaRouter);
  app.use(`${settings.API_V1_PREFIX}/comunicacion`, comunicacionRouter);
  app.use(`${settings.API_V1_PREFIX}/mundo-asha`, mundoAshaRouter);

  if (servesFrontend) {
    app.get(/.*/, (req, res, next) => {
      if (
        req.path.startsWith(`${settings.API_V1_PREFIX}/`) ||
        req.path === '/health' ||
        req.path.startsWith('/health/') ||
        !req.accepts('html')
      ) {
        return next();
      }

      return res.sendFile(frontendIndexPath);
    });
  }

  // Error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
