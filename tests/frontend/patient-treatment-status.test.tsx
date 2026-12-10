import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PatientTreatmentStatus } from '@/modules/terapeuta/presentation/TerapeutaPacientes/PatientTreatmentStatus';

const { listMock, closeTreatmentMock } = vi.hoisted(() => ({
  listMock: vi.fn(),
  closeTreatmentMock: vi.fn(),
}));

vi.mock('@/modules/auth/application/useAuth', () => ({
  useAuth: () => ({ role: 'TERAPEUTA', user: { id_usuario: 7, rol: 'TERAPEUTA' } }),
}));

vi.mock('@/shared/application/hooks/useRoleProfile', () => ({
  useRoleProfile: () => ({ data: { perfil_terapeuta: { id_terapeuta: 7 } }, isPending: false }),
}));

vi.mock('@/modules/clinica/infrastructure/clinicalService', () => ({
  treatmentsService: {
    list: listMock,
  },
  clinicaService: {
    closeTreatment: closeTreatmentMock,
  },
}));

function renderStatus(patientId = 12) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={client}>
      <PatientTreatmentStatus patientId={patientId} />
    </QueryClientProvider>,
  );
}

describe('PatientTreatmentStatus', () => {
  beforeEach(() => {
    listMock.mockReset();
    closeTreatmentMock.mockReset();
  });

  it('announces error, differentiates from missing plan, and retries via refetch', async () => {
    listMock
      .mockRejectedValueOnce(new Error('Fallo de red'))
      .mockResolvedValueOnce({ items: [], total: 0 });

    renderStatus();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No se pudo cargar el plan');
    expect(screen.queryByText('Sin plan publicado')).toBeNull();

    const retryBtn = screen.getByRole('button', { name: 'Reintentar' });
    expect(retryBtn.className).toContain('min-h-11');
    expect(retryBtn.className).toContain('min-w-11');
    expect(retryBtn.className).toContain('focus-visible:');

    fireEvent.click(retryBtn);

    expect(await screen.findByText('Sin plan publicado')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(2);
  });

  it('renders Cerrar tratamiento with >=44px hit area, focus-visible, and opens confirmation modal', async () => {
    listMock.mockResolvedValueOnce({
      items: [
        {
          id_tratamiento: 5,
          id_sesion_origen: 99,
          id_terapeuta: 7,
          nombre_tratamiento: 'Plan de articulación',
          estado_tratamiento: 'ACTIVO',
          sesiones_realizadas: 3,
          sesiones_recomendadas: 8,
        },
      ],
      total: 1,
    });

    renderStatus();

    const closeBtn = await screen.findByRole('button', { name: 'Cerrar tratamiento' });
    expect(closeBtn.className).toContain('min-h-11');
    expect(closeBtn.className).toContain('min-w-11');
    expect(closeBtn.className).toContain('focus-visible:');

    fireEvent.click(closeBtn);
    expect(await screen.findByRole('heading', { name: 'Cerrar tratamiento' })).toBeInTheDocument();
  });

  it('refetches treatments on close, keeps confirmation and pending warning visible, and updates badge', async () => {
    listMock
      .mockResolvedValueOnce({
        items: [
          {
            id_tratamiento: 5,
            id_sesion_origen: 99,
            id_terapeuta: 7,
            nombre_tratamiento: 'Plan de articulación',
            estado_tratamiento: 'ACTIVO',
            sesiones_realizadas: 3,
            sesiones_recomendadas: 8,
          },
        ],
        total: 1,
      })
      .mockResolvedValueOnce({
        items: [
          {
            id_tratamiento: 5,
            id_sesion_origen: 99,
            id_terapeuta: 7,
            nombre_tratamiento: 'Plan de articulación',
            estado_tratamiento: 'ALTA',
            sesiones_realizadas: 3,
            sesiones_recomendadas: 8,
          },
        ],
        total: 1,
      });

    closeTreatmentMock.mockResolvedValueOnce({
      citas_futuras_pendientes: 2,
    });

    renderStatus();

    const closeBtn = await screen.findByRole('button', { name: 'Cerrar tratamiento' });
    fireEvent.click(closeBtn);

    const confirmBtn = await screen.findByRole('button', { name: 'Confirmar cierre' });
    fireEvent.click(confirmBtn);

    expect(await screen.findByRole('status')).toHaveTextContent('El tratamiento quedó cerrado (alta terapéutica).');
    expect(screen.getByRole('note')).toHaveTextContent('Quedan 2 cita(s) futura(s) vinculadas a este plan.');
    expect(listMock).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: 'Entendido' }));

    expect(await screen.findByText('Alta terapéutica')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cerrar tratamiento' })).toBeNull();
  });

  it('keeps success confirmation and pending warning when refetch fails, shows refresh alert, and retries refresh', async () => {
    listMock
      .mockResolvedValueOnce({
        items: [
          {
            id_tratamiento: 5,
            id_sesion_origen: 99,
            id_terapeuta: 7,
            nombre_tratamiento: 'Plan de articulación',
            estado_tratamiento: 'ACTIVO',
            sesiones_realizadas: 3,
            sesiones_recomendadas: 8,
          },
        ],
        total: 1,
      })
      .mockRejectedValueOnce(new Error('Error al refrescar'))
      .mockResolvedValueOnce({
        items: [
          {
            id_tratamiento: 5,
            id_sesion_origen: 99,
            id_terapeuta: 7,
            nombre_tratamiento: 'Plan de articulación',
            estado_tratamiento: 'ALTA',
            sesiones_realizadas: 3,
            sesiones_recomendadas: 8,
          },
        ],
        total: 1,
      });

    closeTreatmentMock.mockResolvedValueOnce({
      citas_futuras_pendientes: 1,
    });

    renderStatus();

    const closeBtn = await screen.findByRole('button', { name: 'Cerrar tratamiento' });
    fireEvent.click(closeBtn);

    const confirmBtn = await screen.findByRole('button', { name: 'Confirmar cierre' });
    fireEvent.click(confirmBtn);

    expect(await screen.findByRole('status')).toHaveTextContent('El tratamiento quedó cerrado (alta terapéutica).');
    expect(screen.getByRole('note')).toHaveTextContent('Quedan 1 cita(s) futura(s) vinculadas a este plan.');
    expect(screen.queryByRole('button', { name: 'Confirmar cierre' })).toBeNull();

    const alerts = await screen.findAllByRole('alert');
    expect(alerts.some((el) => el.textContent?.includes('No se pudo actualizar la ficha'))).toBe(true);
    expect(listMock).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar actualización' }));
    expect(await screen.findByText('Alta terapéutica')).toBeInTheDocument();
    expect(listMock).toHaveBeenCalledTimes(3);

    fireEvent.click(screen.getByRole('button', { name: 'Entendido' }));
    expect(screen.queryByRole('button', { name: 'Cerrar tratamiento' })).toBeNull();
  });

  it('hides Cerrar tratamiento and shows read-only notice for active treatment owned by another therapist', async () => {
    listMock.mockResolvedValueOnce({
      items: [
        {
          id_tratamiento: 8,
          id_sesion_origen: 105,
          id_terapeuta: 19,
          terapeuta_nombre: 'Dra. Lucía Paredes',
          nombre_tratamiento: 'Plan de fluidez',
          estado_tratamiento: 'ACTIVO',
          sesiones_realizadas: 2,
          sesiones_recomendadas: 6,
        },
      ],
      total: 1,
    });

    renderStatus();

    expect(await screen.findByText('2 de 6 sesiones realizadas')).toBeInTheDocument();
    expect(screen.getByText('Plan activo')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cerrar tratamiento' })).toBeNull();
    expect(screen.getByText('Solo lectura · A cargo de Dra. Lucía Paredes')).toBeInTheDocument();
    expect(closeTreatmentMock).not.toHaveBeenCalled();
  });
});
