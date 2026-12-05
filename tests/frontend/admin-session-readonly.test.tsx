import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderRoute } from './helpers';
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
});
