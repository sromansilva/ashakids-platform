import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '@/modules/auth/application/AuthContext';
import type { User } from '@/modules/auth/domain/auth';
import { TerapeutaDatosActividad } from '@/modules/terapeuta/presentation/TerapeutaDatosActividad';
import { patientsService } from '@/modules/clinica/infrastructure/clinicalService';

const therapistUser: User = {
  id_usuario: 1,
  codigo_usuario: 'terapeuta-1',
  nombres: 'Laura',
  apellidos: 'Mendoza',
  rol: 'TERAPEUTA',
  roles: ['TERAPEUTA'],
  activo: true,
  email: 'terapeuta@example.invalid',
};

function renderWithProviders() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider
        value={{
          user: therapistUser,
          role: 'TERAPEUTA',
          isAuthenticated: true,
          isLoading: false,
          login: vi.fn(),
          logout: vi.fn(),
          refreshUser: vi.fn(),
        }}
      >
        <TerapeutaDatosActividad />
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

vi.mock('@/modules/clinica/infrastructure/clinicalService', () => ({
  patientsService: {
    list: vi.fn(),
    phonemeAnalytics: vi.fn(),
  },
}));

describe('TerapeutaDatosActividad', () => {
  it('renderiza tarjetas en móvil y tabla en escritorio con los mismos datos esenciales y encabezados accesibles', async () => {
    vi.mocked(patientsService.list).mockResolvedValue({
      items: [
        {
          id_paciente: 1,
          nombres_paciente: 'Lucía',
          apellidos_paciente: 'Torres',
          activo: true,
        },
      ],
      total: 1,
      limit: 100,
      offset: 0,
    } as never);

    vi.mocked(patientsService.phonemeAnalytics).mockResolvedValue({
      resultados_clinicos: [],
      practica_ludica: [],
      actividades_adaptativas: [
        {
          mundo: 'HABLA',
          actividad: 'sound:tren_sonidos',
          completadas: 3,
          intentos: 5,
          duracion_segundos: 125,
          ultima_practica: '2026-10-10T10:00:00Z',
        },
      ],
    } as never);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getAllByText('Taller de los Sonidos')).toHaveLength(2);
    });

    expect(screen.getAllByText('tren sonidos')).toHaveLength(2);
    expect(screen.getAllByText('3/5')).toHaveLength(2);
    expect(screen.getAllByText('2 min 5 s')).toHaveLength(2);

    const mobileList = screen.getByRole('list', { name: 'Participación en actividades adaptativas' });
    expect(mobileList).toHaveClass('md:hidden');

    const headers = screen.getAllByRole('columnheader');
    expect(headers).toHaveLength(5);
    headers.forEach((header) => {
      expect(header).toHaveAttribute('scope', 'col');
    });

    const select = screen.getByRole('combobox');
    expect(select).toHaveClass('min-h-11');
  });

  it('muestra el estado vacío cuando no hay actividades adaptativas', async () => {
    vi.mocked(patientsService.list).mockResolvedValue({
      items: [
        {
          id_paciente: 1,
          nombres_paciente: 'Lucía',
          apellidos_paciente: 'Torres',
          activo: true,
        },
      ],
      total: 1,
      limit: 100,
      offset: 0,
    } as never);

    vi.mocked(patientsService.phonemeAnalytics).mockResolvedValue({
      resultados_clinicos: [],
      practica_ludica: [],
      actividades_adaptativas: [],
    } as never);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Aún no hay actividades adaptativas registradas en este periodo.')).toBeInTheDocument();
    });
  });

  it('formatea las fechas en America/Lima incluso cuando el host usa TZ=UTC', async () => {
    const previousTz = process.env.TZ;
    process.env.TZ = 'UTC';

    try {
      vi.mocked(patientsService.list).mockResolvedValue({
        items: [
          {
            id_paciente: 1,
            nombres_paciente: 'Lucía',
            apellidos_paciente: 'Torres',
            activo: true,
          },
        ],
        total: 1,
        limit: 100,
        offset: 0,
      } as never);

      vi.mocked(patientsService.phonemeAnalytics).mockResolvedValue({
        resultados_clinicos: [],
        practica_ludica: [],
        actividades_adaptativas: [
          {
            mundo: 'HABLA',
            actividad: 'sound:tren_sonidos',
            completadas: 3,
            intentos: 5,
            duracion_segundos: 125,
            ultima_practica: '2026-10-10T02:30:00Z',
          },
        ],
      } as never);

      renderWithProviders();

      await waitFor(() => {
        expect(screen.getAllByText('9 oct. 2026')).toHaveLength(2);
      });
    } finally {
      if (previousTz === undefined) {
        delete process.env.TZ;
      } else {
        process.env.TZ = previousTz;
      }
    }
  });

  it('no muestra carga de analíticas, paneles ni tablas cuando no hay pacientes activos', async () => {
    vi.mocked(patientsService.list).mockResolvedValue({
      items: [],
      total: 0,
      limit: 100,
      offset: 0,
    } as never);
    vi.mocked(patientsService.phonemeAnalytics).mockClear();

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('No hay pacientes activos vinculados a esta cuenta profesional.')).toBeInTheDocument();
    });

    expect(screen.queryByText(/Cargando datos/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Actividad por fonema' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Participación en actividades adaptativas' })).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(patientsService.phonemeAnalytics).not.toHaveBeenCalled();
  });

  it('muestra RemoteFeedback con reintento y oculta el estado vacío cuando falla la consulta de analíticas', async () => {
    vi.mocked(patientsService.list).mockResolvedValue({
      items: [
        {
          id_paciente: 1,
          nombres_paciente: 'Lucía',
          apellidos_paciente: 'Torres',
          activo: true,
        },
      ],
      total: 1,
      limit: 100,
      offset: 0,
    } as never);

    vi.mocked(patientsService.phonemeAnalytics).mockRejectedValue(new Error('Error al cargar analíticas'));

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /reintentar/i })).toBeInTheDocument();
    });

    expect(screen.queryByText('Aún no hay actividades adaptativas registradas en este periodo.')).not.toBeInTheDocument();
  });
});
