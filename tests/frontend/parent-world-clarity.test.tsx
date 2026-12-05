import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MundoAshaHome } from '../../frontend/src/modules/padre/presentation/Sessions/MundoAshaHome';
import { FamilyWorlds } from '../../frontend/src/modules/padre/presentation/dashboard/FamilyWorlds';
import { WorldMap } from '../../frontend/src/modules/padre/presentation/Sessions/WorldMap';
import { WordWorld } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordWorld';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('../../frontend/src/modules/auth/application/useAuth', () => ({
  useAuth: () => ({
    user: { id_usuario: 10 },
    role: 'PADRE',
  }),
}));

vi.mock('../../frontend/src/modules/padre/application/useSelectedFamilyPatient', () => ({
  useSelectedFamilyPatient: () => ({
    patients: { isPending: false, isSuccess: true, error: null, refetch: vi.fn() },
    children: [],
    patient: null,
    selectPatient: vi.fn(),
  }),
}));

describe('Parent Mundo ASHA clarity improvements', () => {
  beforeEach(() => {
    navigateMock.mockReset();
  });

  it('renders an accessible empty-child card in MundoAshaHome with a CTA to /padre/config?tab=hijos', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <MundoAshaHome go={vi.fn()} />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(
      screen.getByRole('heading', { name: 'Aún no tienes hijos registrados' })
    ).toBeInTheDocument();
    expect(screen.getByText(/pestaña «Mis hijos»/i)).toBeInTheDocument();

    const cta = screen.getByRole('button', { name: 'Ir a Mis hijos' });
    fireEvent.click(cta);
    expect(navigateMock).toHaveBeenCalledWith('/padre/config?tab=hijos');
  });

  it('explains recommended phoneme notation in WorldMap without clinical claims', () => {
    render(
      <WorldMap
        onOpen={vi.fn()}
        worlds={[
          {
            id: 'LENGUAJE',
            name: 'La Isla de las Palabras',
            description: 'Juegos de lenguaje',
            asignado: true,
            completados: [],
            levels: [{ number: 1, title: 'Nivel 1' }],
            recomendado_esta_semana: true,
            fonemas_recomendados: ['/rr/', '/pl/'],
          } as never,
        ]}
      />
    );

    const islandButton = screen.getByRole('button', {
      name: /La Isla de las Palabras.*Sonidos elegidos por el terapeuta: \/rr\/, \/pl\//i,
    });
    expect(islandButton).toBeInTheDocument();
  });

  it('explains phoneme notation and preserves the speech recognition disclaimer in WordWorld', () => {
    render(
      <WordWorld
        back={vi.fn()}
        legacy={vi.fn()}
        patientId={1}
        birthDate="2020-01-01"
        focusedPhonemes={['/rr/', '/pl/']}
      />
    );

    const recommendation = screen.getByRole('region', {
      name: 'Recomendación del terapeuta',
    });
    expect(recommendation).toHaveTextContent(
      /El plan prioriza \/rr\/, \/pl\/\./
    );
    expect(recommendation).toHaveTextContent(
      /Las anotaciones entre barras \(como \/rr\/ o \/pl\/\) indican el sonido o grupo de sonidos que el terapeuta eligió para practicar\./
    );
    expect(recommendation).toHaveTextContent(
      /El reconocimiento de voz compara la palabra completa; no evalúa ni confirma la pronunciación del fonema\./
    );
  });

  it('blocks playing cached assigned worlds in FamilyWorlds when progress.error is present and offers retry', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const refetchMock = vi.fn();
    const onOpenWorldMock = vi.fn();

    const cachedProgress = {
      mundos: [
        {
          id: 'HABLA',
          name: 'Bosque de los Sonidos',
          description: 'Juegos de habla',
          asignado: true,
          completados: [1],
          levels: [{ number: 1, title: 'Nivel 1' }],
        },
      ],
    };

    const errorProgress = {
      data: cachedProgress,
      error: new Error('Network error'),
      isPending: false,
      isSuccess: false,
      refetch: refetchMock,
    } as never;

    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <FamilyWorlds
          patientId={1}
          progress={errorProgress}
          worldId={null}
          onOpenWorld={onOpenWorldMock}
          onBack={vi.fn()}
          onFamily={vi.fn()}
        />
      </QueryClientProvider>
    );

    expect(screen.queryByRole('button', { name: /Jugar:/i })).not.toBeInTheDocument();
    expect(screen.queryByText('Por descubrir con tu terapeuta')).not.toBeInTheDocument();
    expect(screen.getAllByText('Asignación sin confirmar').length).toBeGreaterThan(0);

    const retryButton = screen.getByRole('button', { name: /Reintentar/i });
    fireEvent.click(retryButton);
    expect(refetchMock).toHaveBeenCalledTimes(1);
    expect(onOpenWorldMock).not.toHaveBeenCalled();

    rerender(
      <QueryClientProvider client={queryClient}>
        <FamilyWorlds
          patientId={1}
          progress={errorProgress}
          worldId="HABLA"
          onOpenWorld={onOpenWorldMock}
          onBack={vi.fn()}
          onFamily={vi.fn()}
        />
      </QueryClientProvider>
    );

    expect(screen.getByText(/No pudimos verificar si este mundo está asignado en el plan activo/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reintentar/i })).toBeInTheDocument();
  });

  it('allows launching assigned worlds in FamilyWorlds when progress.isSuccess is true without error', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const onOpenWorldMock = vi.fn();

    render(
      <QueryClientProvider client={queryClient}>
        <FamilyWorlds
          patientId={1}
          progress={{
            data: {
              mundos: [
                {
                  id: 'HABLA',
                  name: 'Bosque de los Sonidos',
                  description: 'Juegos de habla',
                  asignado: true,
                  completados: [],
                  levels: [{ number: 1, title: 'Nivel 1' }],
                },
              ],
            },
            error: null,
            isPending: false,
            isSuccess: true,
            refetch: vi.fn(),
          } as never}
          worldId={null}
          onOpenWorld={onOpenWorldMock}
          onBack={vi.fn()}
          onFamily={vi.fn()}
        />
      </QueryClientProvider>
    );

    const playButton = screen.getByRole('button', { name: /Jugar: Taller de los Sonidos/i });
    fireEvent.click(playButton);
    expect(onOpenWorldMock).toHaveBeenCalledWith('HABLA');
  });
});
