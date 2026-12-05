import { randomUUID } from 'node:crypto';
import type { AuthenticatedUser } from '../../../core/middleware/auth.middleware.js';
import { incidenciasService } from '../../incidencias/incidencias.service.js';
import { soporteRepository } from '../infrastructure/soporte.repository.js';
import { notasRepository } from '../../incidencias/infrastructure/notas.repository.js';
import type { EstadoSoporte, FiltrosSoporte } from '../domain/soporte.js';

const notFound = () => Object.assign(new Error('Incidencia técnica no encontrada.'), { status: 404 });
export const soporteService = {
  listar: (filters: FiltrosSoporte) => soporteRepository.listar(filters),
  async obtener(id: number) {
    const ticket = await soporteRepository.obtener(id);
    if (!ticket) throw notFound();
    return ticket;
  },
  async crear(user: AuthenticatedUser, body: { tipo: 'Cuentas y Permisos' | 'Seguridad y Acceso'; descripcion: string; envio_id?: string }) {
    // Classification, priority and initial state remain owned by the incident workflow.
    const ticket = await incidenciasService.crear(user.id_usuario, 'SOPORTE_TECNICO', 'Soporte Técnico', {
      ...body, envio_id: body.envio_id ?? randomUUID(),
    });
    return {
      id_incidencia: ticket.id_incidencia,
      ticket: ticket.ticket,
      tipo: ticket.tipo,
      estado: ticket.estado,
      fecha_creacion: ticket.fecha_creacion,
    };
  },
  async estado(id: number, user: AuthenticatedUser, estado: EstadoSoporte) {
    if (!Number.isSafeInteger(user.id_usuario) || user.id_usuario <= 0) {
      throw Object.assign(new Error('Actor autenticado inválido.'), { status: 401 });
    }
    const ticket = await soporteRepository.estado(id, estado, user.id_usuario);
    if (!ticket) throw notFound();
    return ticket;
  },
  async notas(id: number) {
    await this.obtener(id);
    return notasRepository.listar(id, true);
  },
  async responder(id: number, user: AuthenticatedUser, body: { contenido: string; interna: boolean }) {
    await this.obtener(id);
    return notasRepository.agregar(id, user.id_usuario, body.contenido, body.interna);
  },
  listarEscalamientos: (user: AuthenticatedUser, pagination: { offset: number; limit: number }) =>
    soporteRepository.listarEscalamientos(user.id_usuario, pagination),
  async obtenerEscalamiento(id: number, user: AuthenticatedUser) {
    const ticket = await soporteRepository.obtenerEscalamiento(id, user.id_usuario);
    if (!ticket) throw notFound();
    return ticket;
  },
  async notasEscalamiento(id: number, user: AuthenticatedUser) {
    await this.obtenerEscalamiento(id, user);
    return notasRepository.listar(id, false);
  },
  async responderEscalamiento(id: number, user: AuthenticatedUser, body: { contenido: string }) {
    await this.obtenerEscalamiento(id, user);
    return notasRepository.agregar(id, user.id_usuario, body.contenido, false);
  },
};
