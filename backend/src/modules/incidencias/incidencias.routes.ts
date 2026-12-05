import { Router, Request, Response, NextFunction } from 'express';
import { incidenciasService } from './incidencias.service.js';
import { authenticate } from '../../core/middleware/auth.middleware.js';

export const incidenciasRouter = Router();

const MAX_ADMIN_OFFSET = 100_000;
const MAX_ADMIN_LIMIT = 100;

function parsePaginationParam(
  raw: unknown,
  defaultValue: number,
  min: number,
  max: number,
  name: string
): number {
  if (raw === undefined || raw === '') return defaultValue;
  if (typeof raw !== 'string' || !/^-?\d+$/.test(raw.trim())) {
    throw Object.assign(new Error(`Parámetro ${name} inválido.`), { status: 400 });
  }
  const parsed = Number(raw.trim());
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    throw Object.assign(new Error(`Parámetro ${name} fuera de rango (${min}–${max}).`), { status: 400 });
  }
  return parsed;
}

// Todas las operaciones de incidencias requieren usuario autenticado
incidenciasRouter.use(authenticate);

// POST /api/v1/incidencias - Registrar nueva incidencia (con clasificación automática)
incidenciasRouter.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as any).user;
    const userId = user?.id_usuario || 1;
    const rol = user?.rol || user?.roles?.[0] || 'PADRE';
    const nombre = `${user?.nombres || 'Usuario'} ${user?.apellidos || 'AshaKids'}`.trim();

    const inc = await incidenciasService.crear(userId, rol, nombre, req.body);
    res.status(201).json(inc);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/incidencias/mis-incidencias - Historial de solicitudes enviadas por el usuario actual
incidenciasRouter.get('/mis-incidencias', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.id_usuario || 1;
    const items = await incidenciasService.listarMisIncidencias(userId);
    res.json({ items, total: items.length });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/incidencias/recibidas/terapeuta - Bandeja de recibidas para terapeuta
incidenciasRouter.get('/recibidas/terapeuta', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as any).user;
    if (user?.rol !== 'TERAPEUTA' && !user?.roles?.includes('TERAPEUTA') && user?.rol !== 'ADMIN') {
      return res.status(403).json({ error: 'Solo terapeutas pueden consultar esta bandeja.' });
    }
    const items = await incidenciasService.listarRecibidasTerapeuta(user.id_usuario);
    res.json({ items, total: items.length });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/incidencias/recibidas/admin - Bandeja de recibidas para administración
incidenciasRouter.get('/recibidas/admin', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = (req as any).user;
    if (user?.rol !== 'ADMIN' && !user?.roles?.includes('ADMIN')) {
      return res.status(403).json({ error: 'Solo administradores pueden consultar esta bandeja.' });
    }
    const offset = parsePaginationParam(req.query.offset, 0, 0, MAX_ADMIN_OFFSET, 'offset');
    const limit = parsePaginationParam(req.query.limit, 50, 1, MAX_ADMIN_LIMIT, 'limit');
    const result = await incidenciasService.listarRecibidasAdmin(offset, limit);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/incidencias/terapeutas-relacionados - Lista de terapeutas para padres (sesiones previas y todos para 'Otro')
incidenciasRouter.get('/terapeutas-relacionados', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).user?.id_usuario || 1;
    const result = await incidenciasService.obtenerTerapeutasRelacionados(userId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/incidencias/:id - Detalle de incidencia con validación de acceso
incidenciasRouter.get('/:id/notas', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) { res.status(400).json({ error: 'Identificador inválido.' }); return; }
    // Existing participants can read public replies; internal support notes never leave its workspace.
    res.json({ items: await incidenciasService.notas(id, req.user!) });
  } catch (error) { next(error); }
});

// POST /api/v1/incidencias/:id/notas - Respuesta pública de Administración a solicitud escalada por soporte técnico
incidenciasRouter.post('/:id/notas', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      res.status(400).json({ error: 'Identificador inválido.' });
      return;
    }
    const nota = await incidenciasService.responderNotaAdmin(id, req.body?.contenido, req.user!);
    res.status(201).json(nota);
  } catch (error) {
    next(error);
  }
});

incidenciasRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const user = (req as any).user;
    const inc = await incidenciasService.obtenerPorId(id, user);
    res.json(inc);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/incidencias/:id/estado - Cambiar estado con validación de roles y permisos
incidenciasRouter.patch('/:id/estado', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { estado } = req.body;
    const user = (req as any).user;
    const inc = await incidenciasService.cambiarEstado(id, estado, user);
    res.json(inc);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/incidencias/:id/redirigir - Redirigir incidencia a otra área
incidenciasRouter.patch('/:id/redirigir', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { area_destino, id_terapeuta } = req.body;
    const user = (req as any).user;
    const inc = await incidenciasService.redirigir(id, area_destino, id_terapeuta, user);
    res.json(inc);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/incidencias/:id/revocar - Revocar estado resuelto (máximo 2 días)
incidenciasRouter.patch('/:id/revocar', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const user = (req as any).user;
    const inc = await incidenciasService.revocar(id, user);
    res.json(inc);
  } catch (err) {
    next(err);
  }
});

// Handlers heredados para compatibilidad con AdminRouter (/api/v1/admin/incidencias)
export async function listarIncidenciasAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const offset = parsePaginationParam(req.query.offset, 0, 0, MAX_ADMIN_OFFSET, 'offset');
    const limit = parsePaginationParam(req.query.limit, 50, 1, MAX_ADMIN_LIMIT, 'limit');
    const result = await incidenciasService.listarRecibidasAdmin(offset, limit);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function cambiarEstadoIncidenciaAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { estado } = req.body;
    const user = (req as any).user || { id_usuario: 1, rol: 'ADMIN', roles: ['ADMIN'] };
    const inc = await incidenciasService.cambiarEstado(id, estado, user);
    res.json(inc);
  } catch (err) {
    next(err);
  }
}

export async function redirigirIncidenciaAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { area_destino, id_terapeuta } = req.body;
    const user = (req as any).user || { id_usuario: 1, rol: 'ADMIN', roles: ['ADMIN'] };
    const inc = await incidenciasService.redirigir(id, area_destino, id_terapeuta, user);
    res.json(inc);
  } catch (err) {
    next(err);
  }
}

export async function revocarIncidenciaAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const id = parseInt(String(req.params.id), 10);
    const user = (req as any).user || { id_usuario: 1, rol: 'ADMIN', roles: ['ADMIN'] };
    const inc = await incidenciasService.revocar(id, user);
    res.json(inc);
  } catch (err) {
    next(err);
  }
}
