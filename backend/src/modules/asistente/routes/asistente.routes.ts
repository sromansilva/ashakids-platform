import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireRoles } from '../../../core/middleware/auth.middleware.js';
import { temas, type AsistenteRole } from '../domain/asistente.types.js';
import { responder } from '../services/asistente.service.js';

const schema = z.object({ pregunta: z.string().trim().min(1).max(500), tema: z.enum(temas).optional() }).strict();
const requests = new Map<number, number[]>();
const cleanup = setInterval(() => {
  const cutoff = Date.now() - 60_000;
  for (const [id, times] of requests) {
    const active = times.filter((time) => time > cutoff);
    if (active.length) requests.set(id, active); else requests.delete(id);
  }
}, 60_000);
cleanup.unref();
export const asistenteRouter = Router();
asistenteRouter.use(authenticate, requireRoles(['PADRE', 'TERAPEUTA']));
asistenteRouter.post('/mensajes', async (req, res) => {
  const user = req.user!;
  // El rol principal de la sesión determina la política, incluso en cuentas multirrol.
  if (user.rol !== 'PADRE' && user.rol !== 'TERAPEUTA') {
    res.status(403).json({ error: 'Permisos insuficientes para este recurso.' }); return;
  }
  const now = Date.now();
  const active = (requests.get(user.id_usuario) ?? []).filter((time) => time > now - 60_000);
  if (active.length >= 10) {
    res.set('Retry-After', String(Math.max(1, Math.ceil((active[0] + 60_000 - now) / 1000))));
    res.status(429).json({ error: 'Has enviado muchos mensajes. Espera un momento y vuelve a intentarlo.' }); return;
  }
  active.push(now); requests.set(user.id_usuario, active);
  const input = schema.safeParse(req.body);
  if (!input.success) { res.status(400).json({ error: 'Revisa la pregunta y el tema enviados.' }); return; }
  res.json(await responder(input.data.pregunta, user.rol as AsistenteRole, input.data.tema));
});
