import { afterEach, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ScheduledSessionLaunchGate } from '@/modules/terapeuta/presentation/ScheduledSessionLaunchGate';

const get = vi.fn();
vi.mock('@/modules/auth/application/useAuth', () => ({ useAuth: () => ({ user: { id_usuario: 3 }, role: 'TERAPEUTA' }) }));
vi.mock('@/modules/clinica/infrastructure/clinicalService', () => ({ appointmentsService: { get: (...args: unknown[]) => get(...args) } }));

const base = {
  id_reserva: 45, estado_reserva: 'CONFIRMADA', modalidad: 'VIRTUAL', id_sesion: null, estado_sesion: null, meet_url: null,
  fecha_hora_inicio: new Date(Date.now() + 60 * 60_000).toISOString(), fecha_hora_fin: new Date(Date.now() + 100 * 60_000).toISOString(),
};
const view = (initialEntry = '/terapeuta/espera/45/panel') => render(
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/terapeuta/espera/:appointmentId/:destination" element={<ScheduledSessionLaunchGate />} />
        <Route path="/terapeuta/sesion/:id" element={<div>Panel abierto</div>} />
      </Routes>
    </MemoryRouter>
  </QueryClientProvider>,
);
afterEach(() => {
  get.mockReset();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('espera el inicio explícito sin abrir nada automáticamente y explica el acceso familiar', async () => {
  get.mockResolvedValue(base);
  view();
  expect(await screen.findByText(/se abrirá cuando inicies la sesión/)).toBeInTheDocument();
  expect(screen.getByText(/la familia podrá entrar a la reunión/)).toBeInTheDocument();
  expect(screen.queryByText('Panel abierto')).not.toBeInTheDocument();
});

it('continúa al panel cuando la sesión ya está en curso', async () => {
  get.mockResolvedValue({ ...base, id_sesion: 9, estado_sesion: 'EN_CURSO' });
  view();
  await waitFor(() => expect(screen.getByText('Panel abierto')).toBeInTheDocument());
});

it('avisa que la cita terminó si nunca se inició', async () => {
  get.mockResolvedValue({ ...base, fecha_hora_inicio: new Date(Date.now() - 90 * 60_000).toISOString(), fecha_hora_fin: new Date(Date.now() - 10 * 60_000).toISOString() });
  view();
  expect(await screen.findByText('La cita ya terminó')).toBeInTheDocument();
});

it('reintenta leer meet_url cuando la sesión está EN_CURSO sin enlace en el primer GET', async () => {
  vi.useFakeTimers();
  const replace = vi.fn();
  vi.stubGlobal('location', { ...window.location, replace });

  get
    .mockResolvedValueOnce({ ...base, id_sesion: 9, estado_sesion: 'EN_CURSO', meet_url: null })
    .mockResolvedValueOnce({ ...base, id_sesion: 9, estado_sesion: 'EN_CURSO', meet_url: null })
    .mockResolvedValue({ ...base, id_sesion: 9, estado_sesion: 'EN_CURSO', meet_url: 'https://meet.google.com/abc-defg-hij' });

  view('/terapeuta/espera/45/meet');
  await vi.advanceTimersByTimeAsync(1000);

  expect(replace).toHaveBeenCalledWith('https://meet.google.com/abc-defg-hij');
  expect(screen.queryByText('La cita necesita revisión')).not.toBeInTheDocument();
});

it('muestra mensaje de Meet preparándose y botón Reintentar si no hay URL tras el límite', async () => {
  get.mockResolvedValue({ ...base, id_sesion: 9, estado_sesion: 'EN_CURSO', meet_url: null });

  view('/terapeuta/espera/45/meet');

  expect(await screen.findByText(/La sesión ya inició, pero el enlace de Google Meet sigue preparándose/, {}, { timeout: 15000 })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Volver a la agenda' })).toBeInTheDocument();
}, 20000);
