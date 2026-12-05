import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PatientTreatmentStatus } from '@/modules/terapeuta/presentation/TerapeutaPacientes/PatientTreatmentStatus';

const { listMock } = vi.hoisted(() => ({
  listMock: vi.fn(),
}));

vi.mock('@/modules/auth/application/useAuth', () => ({
  useAuth: () => ({ user: { id_usuario: 7, rol: 'TERAPEUTA' } }),
}));

vi.mock('@/modules/clinica/infrastructure/clinicalService', () => ({
  treatmentsService: {
    list: listMock,
  },
  clinicaService: {
    closeTreatment: vi.fn(),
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
});
