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
const view = () => render(
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={['/terapeuta/espera/45/panel']}>
      <Routes>
        <Route path="/terapeuta/espera/:appointmentId/:destination" element={<ScheduledSessionLaunchGate />} />
        <Route path="/terapeuta/sesion/:id" element={<div>Panel abierto</div>} />
      </Routes>
    </MemoryRouter>
  </QueryClientProvider>,
);
afterEach(() => get.mockReset());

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
