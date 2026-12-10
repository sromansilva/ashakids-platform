import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticate, getSessionToken, requireRoles } from '../../core/middleware/auth.middleware.js';
import { authService } from '../auth/services/auth.service.js';
import { usuariosService } from './usuarios.service.js';

export const usuariosRouter = Router();

// The directory and account-management operations are for administrators only.
usuariosRouter.use(authenticate);
const requireAdmin = requireRoles(['ADMIN']);

const rolesFilter = z.enum(['ADMIN', 'TERAPEUTA', 'PADRE', 'SOPORTE_TECNICO']);
const listQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  rol: rolesFilter.optional(),
  activo: z.enum(['true', 'false']).transform(value => value === 'true').optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(10_000_000).default(0),
}).strict();

const accountIdSchema = z.string().regex(/^[1-9]\d{0,8}$/).transform(Number);
const accountIdentitySchema = z.object({
  nombres: z.string().trim().min(1).max(60),
  apellidos: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(150).transform(value => value.toLowerCase()),
});
const createAccountSchema = accountIdentitySchema.extend({
  rol: z.enum(['PADRE', 'TERAPEUTA']),
}).strict();
const adminEditSchema = z.object({
  nombres: z.string().trim().min(1).max(60).optional(),
  apellidos: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().email().max(150).transform(value => value.toLowerCase()).optional(),
  activo: z.boolean().optional(),
}).strict().refine(value => Object.keys(value).length > 0, { message: 'Incluye al menos un campo para actualizar.' });
const selfPasswordChangeSchema = z.object({
  current_password: z.string().min(1).max(128),
  password: z.string().min(12).max(128),
}).strict();

function badRequest(res: Response, message: string) {
  return res.status(400).json({ error: message, detail: message });
}

function isAdmin(req: Request): boolean {
  return req.user?.rol === 'ADMIN' || Boolean(req.user?.roles.includes('ADMIN'));
}

// GET /api/v1/usuarios
usuariosRouter.get('/', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = listQuerySchema.safeParse(req.query);
    if (!parsed.success) return badRequest(res, 'Los filtros de búsqueda no son válidos.');
    const result = await usuariosService.listar(parsed.data);
    res.header('X-Total-Count', String(result.total));
    res.json(result.items);
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/usuarios: only secure family/therapist invitations are supported.
usuariosRouter.post('/', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createAccountSchema.safeParse(req.body);
    if (!parsed.success) return badRequest(res, 'Solo se pueden invitar cuentas PADRE o TERAPEUTA con datos válidos. Las cuentas ADMIN no se crean desde este flujo.');
    const user = await usuariosService.crear(parsed.data, req.user?.id_usuario);
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/usuarios/:key
usuariosRouter.get('/:key', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedId = accountIdSchema.safeParse(req.params.key);
    if (!parsedId.success) return badRequest(res, 'El identificador del usuario no es válido.');
    const user = await usuariosService.detalle(parsedId.data);
    if (!user) return res.status(404).json({ detail: 'Usuario no encontrado' });
    res.json(user);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/usuarios/:key. Admins may edit account metadata; other roles may
// only change their own password, using the same verification/session revocation as /auth.
usuariosRouter.patch('/:key', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedId = accountIdSchema.safeParse(req.params.key);
    if (!parsedId.success) return badRequest(res, 'El identificador del usuario no es válido.');

    if (isAdmin(req)) {
      const parsedBody = adminEditSchema.safeParse(req.body);
      if (!parsedBody.success) return badRequest(res, 'Los datos de la cuenta no son válidos.');
      const user = await usuariosService.editar(parsedId.data, parsedBody.data, req.user?.id_usuario);
      if (!user) return res.status(404).json({ detail: 'Usuario no encontrado' });
      return res.json(user);
    }

    if (!req.user || req.user.id_usuario !== parsedId.data) {
      return res.status(403).json({ error: 'Solo puedes cambiar la contraseña de tu propia cuenta.' });
    }
    const parsedPassword = selfPasswordChangeSchema.safeParse(req.body);
    if (!parsedPassword.success) return badRequest(res, 'Para cambiar la contraseña ingresa la contraseña actual y una nueva de 12 a 128 caracteres.');
    const result = await authService.changePassword(
      req.user.id_usuario,
      parsedPassword.data.current_password,
      parsedPassword.data.password,
      getSessionToken(req),
    );
    return res.json(result);
  } catch (err) {
    next(err);
  }
});
