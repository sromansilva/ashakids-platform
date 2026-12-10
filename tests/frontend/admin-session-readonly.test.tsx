import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderRoute } from './helpers';
import { ApiError } from '@/core/api/client';
import { sessionsService } from '@/modules/clinica/infrastructure/clinicalService';

describe('Admin clinical report read-only policy', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens a clinical report read-only for ADMIN', async () => {
    vi.spyOn(sessionsService, 'adminReports').mockResolvedValue({
      items: [{
        id_sesion: 202,
        paciente_nombre: 'Mateo Quispe',
        fecha_sesion: '2026-10-10T15:00:00Z',
        estado_reporte: 'BORRADOR',
      }],
      total: 1,
    });
    vi.spyOn(sessionsService, 'report').mockResolvedValue({
      id_sesion: 202,
      id_reporte_sesion: 302,
      fecha_creacion: '2026-10-10T15:45:00Z',
      estado_reporte: 'BORRADOR',
      id_usuario_firma: null,
      fecha_firma: null,
      firmado_por: null,
      observaciones_iniciales: 'Observación revisada',
      objetivos_trabajados: 'Objetivos de la sesión',
      nivel_ayuda: 'Apoyo moderado',
      proximos_pasos: 'Continuar el plan acordado',
    });

    renderRoute('/admin/sesiones', 'ADMIN');

    fireEvent.click(await screen.findByRole('button', { name: 'Ver reporte clínico de Mateo Quispe' }));
    expect(await screen.findByText('Reporte de sesión #202')).toBeInTheDocument();
    expect(await screen.findByText('Observación revisada')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Actualizar datos|Actualizar estado|Guardar reporte|Firmar y publicar/i })).not.toBeInTheDocument();
  });

  it('keeps cached report and PDF access on transient 5xx/network revalidation errors', async () => {
    vi.spyOn(sessionsService, 'adminReports').mockResolvedValue({
      items: [{
        id_sesion: 202,
        paciente_nombre: 'Mateo Quispe',
        fecha_sesion: '2026-10-10T15:00:00Z',
        estado_reporte: 'FIRMADO',
      }],
      total: 1,
    });
    const reportSpy = vi.spyOn(sessionsService, 'report')
      .mockResolvedValueOnce({
        id_sesion: 202,
        id_reporte_sesion: 302,
        fecha_creacion: '2026-10-10T15:45:00Z',
        estado_reporte: 'FIRMADO',
        id_usuario_firma: 10,
        fecha_firma: '2026-10-10T16:00:00Z',
        firmado_por: 'Dra. Ana',
        observaciones_iniciales: 'Observación en caché',
        objetivos_trabajados: 'Objetivos de la sesión',
        nivel_ayuda: 'Apoyo moderado',
        proximos_pasos: 'Continuar el plan acordado',
      })
      .mockRejectedValueOnce(new ApiError('Error temporal del servidor', 503));

    renderRoute('/admin/sesiones', 'ADMIN');

    fireEvent.click(await screen.findByRole('button', { name: 'Ver reporte clínico de Mateo Quispe' }));
    expect(await screen.findByText('Observación en caché')).toBeInTheDocument();

    // Trigger revalidation by closing and reopening or clicking retry if available;
    // here we close and reopen the detail to trigger a second fetch with cached data.
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Ver reporte clínico de Mateo Quispe' }));

    expect(await screen.findByText('Error temporal del servidor')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.getByText('Observación en caché')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Descargar reporte PDF' })).toBeInTheDocument();
    expect(reportSpy).toHaveBeenCalledTimes(2);
  });

  it.each([401, 403, 404])('hides cached report on %i revalidation errors', async (status) => {
    vi.spyOn(sessionsService, 'adminReports').mockResolvedValue({
      items: [{
        id_sesion: 202,
        paciente_nombre: 'Mateo Quispe',
        fecha_sesion: '2026-10-10T15:00:00Z',
        estado_reporte: 'FIRMADO',
      }],
      total: 1,
    });
    vi.spyOn(sessionsService, 'report')
      .mockResolvedValueOnce({
        id_sesion: 202,
        id_reporte_sesion: 302,
        fecha_creacion: '2026-10-10T15:45:00Z',
        estado_reporte: 'FIRMADO',
        id_usuario_firma: 10,
        fecha_firma: '2026-10-10T16:00:00Z',
        firmado_por: 'Dra. Ana',
        observaciones_iniciales: 'Observación confidencial',
        objetivos_trabajados: 'Objetivos de la sesión',
        nivel_ayuda: 'Apoyo moderado',
        proximos_pasos: 'Continuar el plan acordado',
      })
      .mockRejectedValueOnce(new ApiError('No autorizado o no disponible', status));

    renderRoute('/admin/sesiones', 'ADMIN');

    fireEvent.click(await screen.findByRole('button', { name: 'Ver reporte clínico de Mateo Quispe' }));
    expect(await screen.findByText('Observación confidencial')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Ver reporte clínico de Mateo Quispe' }));

    expect(await screen.findByText('No autorizado o no disponible')).toBeInTheDocument();
    expect(screen.queryByText('Observación confidencial')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Descargar reporte PDF' })).not.toBeInTheDocument();
  });
});
