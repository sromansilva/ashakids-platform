import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MundoAshaLaberinto } from '@/modules/padre/presentation/MundoAshaLaberinto';

const mockUseRemote = vi.fn();
const mockAttempt = vi.fn();

vi.mock('@/modules/padre/application/useSelectedFamilyPatient', () => ({
  useSelectedFamilyPatient: () => ({
    patients: { isPending: false, isSuccess: true },
    patient: { id_paciente: 7, nombres_paciente: 'Leo', apellidos_paciente: 'Pérez' },
  }),
}));

vi.mock('@/shared/application/hooks/useRemoteData', () => ({
  useRemote: (...args: unknown[]) => mockUseRemote(...args),
}));

vi.mock('@/modules/mundo_asha/infrastructure/learningGames', () => ({
  learningGames: {
    attempt: (...args: unknown[]) => mockAttempt(...args),
    progress: vi.fn(),
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mockAttempt.mockResolvedValue({});
  mockUseRemote.mockReturnValue({
    data: {
      version: 'basica-1',
      mundos: [{
        id: 'LENGUAJE',
        asignado: true,
        recomendado_esta_semana: true,
        fonemas_recomendados: ['/r/', '/rr/', '/s/', '/pl/', '/tr/'],
      }],
    },
    isPending: false,
    isSuccess: true,
    error: null,
    refetch: vi.fn(),
  });
});

it('allows choosing any recommended phoneme and preserves the selected target across stages', () => {
  render(<MundoAshaLaberinto go={vi.fn()} />);

  const singleR = screen.getByRole('button', { name: 'Practicar /r/ recomendado esta semana' });
  const doubleR = screen.getByRole('button', { name: 'Practicar /rr/ recomendado esta semana' });
  const clusterTr = screen.getByRole('button', { name: 'Practicar /tr/ recomendado esta semana' });
  expect(singleR).toHaveAttribute('aria-pressed', 'true');
  expect(doubleR).toHaveAttribute('aria-pressed', 'false');
  expect(clusterTr).toBeInTheDocument();

  fireEvent.click(doubleR);
  expect(singleR).toHaveAttribute('aria-pressed', 'false');
  expect(doubleR).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('Recomendada para /rr/')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Entrar al laberinto' }));
  expect(screen.getByText('El perro de Roque no tiene rabo')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Salir' }));
  fireEvent.click(screen.getByRole('button', { name: 'Practicar /tr/ recomendado esta semana' }));
  expect(screen.getByText('Recomendada para /tr/')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Entrar al laberinto' }));
  expect(screen.getByText('El tren atraviesa el puente')).toBeInTheDocument();
});

describe('MundoAshaLaberinto persistence matrix', () => {
  it('shows free practice and does not record when recomendado_esta_semana is false', async () => {
    mockUseRemote.mockReturnValue({
      data: {
        version: 'basica-1',
        mundos: [{
          id: 'LENGUAJE',
          asignado: true,
          recomendado_esta_semana: false,
          fonemas_recomendados: ['/r/'],
        }],
      },
      isPending: false,
      isSuccess: true,
      error: null,
      refetch: vi.fn(),
    });

    render(<MundoAshaLaberinto go={vi.fn()} />);
    expect(screen.getByText('Práctica libre · sin registro')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Entrar al laberinto' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Elegir: Caracol' }));
    });
    expect(mockAttempt).not.toHaveBeenCalled();
  });

  it('shows free practice and does not record when selected phoneme is not in fonemas_recomendados', async () => {
    mockUseRemote.mockReturnValue({
      data: {
        version: 'basica-1',
        mundos: [{
          id: 'LENGUAJE',
          asignado: true,
          recomendado_esta_semana: true,
          fonemas_recomendados: ['/r/'],
        }],
      },
      isPending: false,
      isSuccess: true,
      error: null,
      refetch: vi.fn(),
    });

    render(<MundoAshaLaberinto go={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Practicar /rr/' }));
    expect(screen.getByText('Práctica libre · sin registro')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Entrar al laberinto' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Elegir: Rabo' }));
    });
    expect(mockAttempt).not.toHaveBeenCalled();
  });

  it('records attempt when asignado, recomendado_esta_semana and recommended phoneme are all true', async () => {
    render(<MundoAshaLaberinto go={vi.fn()} />);
    expect(screen.getByText('Recomendada para /r/')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Entrar al laberinto' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Elegir: Caracol' }));
    });
    expect(mockAttempt).toHaveBeenCalledTimes(1);
  });
});

describe('MundoAshaLaberinto speech synthesis lifecycle', () => {
  it('blocks answers while speaking and unlocks on onend / onerror, cancelling on unmount', () => {
    let lastUtterance: {
      onstart: (() => void) | null;
      onend: (() => void) | null;
      onerror: (() => void) | null;
    } | null = null;

    const speak = vi.fn((u) => {
      lastUtterance = u;
      u.onstart?.();
    });
    const cancel = vi.fn();

    vi.stubGlobal('speechSynthesis', { speak, cancel });
    vi.stubGlobal('SpeechSynthesisUtterance', class {
      text: string;
      lang = '';
      rate = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    });

    const { unmount } = render(<MundoAshaLaberinto go={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Entrar al laberinto' }));

    fireEvent.click(screen.getByRole('button', { name: 'Escuchar fragmento en síntesis de voz' }));
    expect(screen.getByRole('button', { name: 'Elegir: Caracol' })).toBeDisabled();

    act(() => {
      lastUtterance?.onend?.();
    });
    expect(screen.getByRole('button', { name: 'Elegir: Caracol' })).not.toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Escuchar fragmento en síntesis de voz' }));
    expect(screen.getByRole('button', { name: 'Elegir: Caracol' })).toBeDisabled();

    act(() => {
      lastUtterance?.onerror?.();
    });
    expect(screen.getByRole('button', { name: 'Elegir: Caracol' })).not.toBeDisabled();

    unmount();
    expect(cancel).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
