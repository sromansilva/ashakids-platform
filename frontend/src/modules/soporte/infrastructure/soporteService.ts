import { apiClient } from '@/core/api/client';
import type { TicketSoporte, FiltrosSoporte, EstadoSoporte } from '../domain/soporte';
import type { Incidencia } from '@/modules/comunicacion/infrastructure/incidenciasService';
import type { IncidentNote } from '@/shared/domain/types/IncidentNote';

const base = '/soporte/incidencias';
const escalamientosBase = '/soporte/escalamientos';
const supportAccessTypes = ['Cuentas y Permisos', 'Seguridad y Acceso'] as const;
type SupportAccessType = (typeof supportAccessTypes)[number];
const isSupportAccessType = (tipo: string): tipo is SupportAccessType =>
  supportAccessTypes.includes(tipo as SupportAccessType);

export const soporteService = {
  listar: (params: FiltrosSoporte, signal?: AbortSignal) => apiClient.get<{ items: TicketSoporte[]; total: number }>(base, { params: { ...params }, signal }),
  obtener: (id: number, signal?: AbortSignal) => apiClient.get<TicketSoporte>(`${base}/${id}`, { signal }),
  crear: async (body: {
    tipo: string;
    titulo?: string;
    descripcion: string;
    envio_id?: string;
  }): Promise<Incidencia> => {
    if (!isSupportAccessType(body.tipo)) throw new Error('Soporte solo puede escalar solicitudes de permisos o acceso.');
    const descripcion = body.titulo?.trim() ? `${body.titulo.trim()}\n${body.descripcion}` : body.descripcion;
    const result = await apiClient.post<Pick<TicketSoporte, 'id_incidencia' | 'ticket' | 'tipo' | 'estado' | 'fecha_creacion'>>(base, {
      tipo: body.tipo,
      descripcion,
      envio_id: body.envio_id,
    });
    return {
      ...result,
      titulo: result.tipo,
      descripcion,
      rol_solicitante: 'SOPORTE_TECNICO',
      estado: result.estado,
      fecha_actualizacion: result.fecha_creacion,
      area_destino: 'ADMINISTRACION',
    };
  },
  estado: (id: number, estado: EstadoSoporte) => apiClient.patch<TicketSoporte>(`${base}/${id}/estado`, { estado }),
  notas: (id: number, signal?: AbortSignal) => apiClient.get<{ items: IncidentNote[] }>(`${base}/${id}/notas`, { signal }),
  responder: (id: number, contenido: string, interna: boolean) => apiClient.post<IncidentNote>(`${base}/${id}/notas`, { contenido, interna }),
  listarEscalamientos: (params: { offset?: number; limit?: number }, signal?: AbortSignal) =>
    apiClient.get<{ items: TicketSoporte[]; total: number }>(escalamientosBase, { params: { ...params }, signal }),
  obtenerEscalamiento: (id: number, signal?: AbortSignal) =>
    apiClient.get<TicketSoporte>(`${escalamientosBase}/${id}`, { signal }),
  notasEscalamiento: (id: number, signal?: AbortSignal) =>
    apiClient.get<{ items: IncidentNote[] }>(`${escalamientosBase}/${id}/notas`, { signal }),
  responderEscalamiento: (id: number, contenido: string) =>
    apiClient.post<IncidentNote>(`${escalamientosBase}/${id}/notas`, { contenido }),
};
