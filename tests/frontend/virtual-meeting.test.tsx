import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Appointment } from '@/modules/clinica/domain/clinical';
import { appointmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import { VirtualMeeting, FAMILY_MEETING_REFRESH_MS } from '@/shared/presentation/components/common/VirtualMeeting';

vi.mock('@/modules/auth/application/useAuth', () => ({ useAuth: () => ({ user: { id_usuario: 3 }, role: 'PADRE' }) }));

const MEET = 'https://meet.google.com/abc-defg-hij';
const appointment: Appointment = {
  id_reserva: 45, id_paciente: 12, id_terapeuta: 4, id_tratamiento: null,
  paciente_nombre: 'Paciente de prueba', terapeuta_nombre: 'Terapeuta de prueba',
  fecha_hora_inicio: '2026-11-05T15:00:00Z', fecha_hora_fin: '2026-11-05T15:40:00Z',
  modalidad: 'VIRTUAL', localizacion: null, estado_reserva: 'CONFIRMADA', fecha_creacion: '2026-11-01T12:00:00Z',
  tipo_cita: 'TERAPIA', id_sesion: 9, meet_url: null, estado_sesion: 'PROGRAMADA',
};

const family = (value: Partial<Appointment>, onRefresh?: () => void) => render(
  <QueryClientProvider client={new QueryClient()}>
    <VirtualMeeting appointment={{ ...appointment, ...value }} professional={false} onRefresh={onRefresh} />
  </QueryClientProvider>,
);

beforeEach(() => { vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-11-05T14:50:00Z')); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

it('antes del inicio la familia ve la espera, sin enlace, y la pantalla se actualiza cada 15 s', () => {
  vi.useFakeTimers();
  const onRefresh = vi.fn();
  // Aunque llegara un enlace por error, no se muestra mientras la sesión no esté en curso.
  family({ meet_url: MEET }, onRefresh);
  expect(screen.getByText('Tu terapeuta aún no inicia la reunión.')).toBeInTheDocument();
  expect(screen.getByText(/Podrás entrar cuando la inicie \(hora programada 10:00\)/)).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
  expect(document.body.innerHTML).not.toContain('meet.google.com');
  expect(screen.queryByText(/profesional puede compartir/i)).not.toBeInTheDocument();
  act(() => { vi.advanceTimersByTime(FAMILY_MEETING_REFRESH_MS * 2); });
  expect(onRefresh).toHaveBeenCalledTimes(2);
});

it('sigue refrescando aunque el padre se vuelva a pintar cada segundo con una función nueva', () => {
  vi.useFakeTimers();
  const onRefresh = vi.fn();
  const tree = (tick: number) => (
    <QueryClientProvider client={new QueryClient()}>
      <VirtualMeeting key="reunion" appointment={{ ...appointment, id_paciente: appointment.id_paciente + 0 * tick }} professional={false} onRefresh={() => onRefresh()} />
    </QueryClientProvider>
  );
  const view = render(tree(0));
  for (let second = 1; second <= 16; second += 1) {
    act(() => { vi.advanceTimersByTime(1000); });
    view.rerender(tree(second));
  }
  expect(onRefresh).toHaveBeenCalledTimes(1);
});

it('con la sesión en curso la familia puede entrar a la reunión', () => {
  const onRefresh = vi.fn();
  family({ estado_sesion: 'EN_CURSO', meet_url: MEET, reunion_disponible: true }, onRefresh);
  const link = screen.getByRole('link', { name: 'Entrar a la reunión' });
  expect(link).toHaveAttribute('href', MEET);
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  expect(screen.queryByText('Tu terapeuta aún no inicia la reunión.')).not.toBeInTheDocument();
});

it('no ofrece a la familia una URL de Meet sin código de sala', () => {
  family({ estado_sesion: 'EN_CURSO', meet_url: 'https://meet.google.com/' });
  expect(screen.queryByRole('link', { name: 'Entrar a la reunión' })).not.toBeInTheDocument();
  expect(screen.getByText(/aún falta el enlace/)).toBeInTheDocument();
});

it('cuando la integración automática está configurada permite solicitar Meet mediante el POST y actualizar la vista', async () => {
  const onRefresh = vi.fn();
  const reconcile = vi.spyOn(appointmentsService, 'reconcileMeet').mockResolvedValue({ meet_estado: 'GENERANDO' });
  render(<QueryClientProvider client={new QueryClient()}><VirtualMeeting appointment={{ ...appointment, meet_automatico_configurado: true, meet_estado: 'NO_DISPONIBLE', puede_reconciliar_meet: true }} professional onRefresh={onRefresh} /></QueryClientProvider>);

  expect(screen.getByRole('status')).toHaveTextContent('No hay un enlace automático de Meet disponible para esta cita todavía.');
  expect(screen.queryByText(/Crea una reunión en Google Meet/)).not.toBeInTheDocument();
  expect(screen.getByText(/agregarlo manualmente como alternativa/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Actualizar estado de Meet' }));
  await waitFor(() => expect(reconcile).toHaveBeenCalledWith(45, false));
  await waitFor(() => expect(onRefresh).toHaveBeenCalledTimes(1));
  expect(screen.getByRole('button', { name: 'Agregar enlace manual' })).toBeInTheDocument();
});

it('cuando la integración automática no está configurada explica que el enlace manual es opcional', () => {
  render(<QueryClientProvider client={new QueryClient()}><VirtualMeeting appointment={{ ...appointment, meet_automatico_configurado: false, puede_reconciliar_meet: false }} professional onRefresh={vi.fn()} /></QueryClientProvider>);

  expect(screen.getByRole('status')).toHaveTextContent('La integración automática de Google Meet no está configurada para este entorno.');
  expect(screen.getByText(/Si te proporcionaron un enlace de sala, puedes agregarlo manualmente/i)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Actualizar estado de Meet' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Agregar enlace manual' })).toBeInTheDocument();
});

it('permite reconciliar Meet aunque el terapeuta no pueda editar el enlace', async () => {
  const onRefresh = vi.fn();
  const reconcile = vi.spyOn(appointmentsService, 'reconcileMeet').mockResolvedValue({ meet_estado: 'GENERANDO' });
  render(<QueryClientProvider client={new QueryClient()}><VirtualMeeting appointment={{ ...appointment, puede_editar: false, meet_automatico_configurado: true, meet_estado: 'NO_DISPONIBLE', puede_reconciliar_meet: true }} professional onRefresh={onRefresh} /></QueryClientProvider>);

  fireEvent.click(screen.getByRole('button', { name: 'Actualizar estado de Meet' }));
  await waitFor(() => expect(reconcile).toHaveBeenCalledWith(45, false));
  await waitFor(() => expect(onRefresh).toHaveBeenCalledTimes(1));
  expect(screen.queryByRole('button', { name: 'Agregar enlace manual' })).not.toBeInTheDocument();
});

it('sincroniza el enlace cuando Calendar ya informa que Meet está listo', async () => {
  vi.spyOn(appointmentsService, 'reconcileMeet').mockResolvedValue({ meet_estado: 'LISTO', meet_url: MEET });
  render(<QueryClientProvider client={new QueryClient()}><VirtualMeeting appointment={{ ...appointment, meet_automatico_configurado: true, meet_estado: 'LISTO', puede_reconciliar_meet: true }} professional /></QueryClientProvider>);

  expect(screen.getByRole('status')).toHaveTextContent('Google indica que Meet está listo. Sincroniza el enlace con AshaKids para abrirlo aquí.');
  fireEvent.click(screen.getByRole('button', { name: 'Sincronizar enlace de Meet' }));
  await waitFor(() => expect(appointmentsService.reconcileMeet).toHaveBeenCalledWith(45, false));
  await waitFor(() => expect(screen.getByRole('link', { name: 'Abrir reunión de Google Meet' })).toHaveAttribute('href', MEET));
});

it('al borrar un enlace recién reconciliado deja de mostrar el enlace antiguo', async () => {
  vi.spyOn(appointmentsService, 'reconcileMeet').mockResolvedValue({ meet_estado: 'LISTO', meet_url: MEET });
  const saveMeeting = vi.spyOn(appointmentsService, 'meeting').mockResolvedValue({ ...appointment, meet_url: null });
  render(<QueryClientProvider client={new QueryClient()}><VirtualMeeting appointment={{ ...appointment, meet_automatico_configurado: true, meet_estado: 'LISTO', puede_reconciliar_meet: true }} professional /></QueryClientProvider>);

  fireEvent.click(screen.getByRole('button', { name: 'Sincronizar enlace de Meet' }));
  await waitFor(() => expect(screen.getByRole('link', { name: 'Abrir reunión de Google Meet' })).toHaveAttribute('href', MEET));
  fireEvent.click(screen.getByRole('button', { name: 'Cambiar enlace' }));
  fireEvent.change(screen.getByLabelText('Enlace de Google Meet'), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar enlace' }));

  await waitFor(() => expect(saveMeeting).toHaveBeenCalledWith(45, null));
  await waitFor(() => expect(screen.queryByRole('link', { name: 'Abrir reunión de Google Meet' })).not.toBeInTheDocument());
  expect(document.body.innerHTML).not.toContain(MEET);
});

it('muestra el enlace manual nuevo guardado aunque las props aún no se actualicen', async () => {
  const newMeet = 'https://meet.google.com/xyz-abcd-efg';
  const saveMeeting = vi.spyOn(appointmentsService, 'meeting').mockResolvedValue({ ...appointment, meet_url: newMeet });
  render(<QueryClientProvider client={new QueryClient()}><VirtualMeeting appointment={{ ...appointment, meet_url: null }} professional /></QueryClientProvider>);

  fireEvent.click(screen.getByRole('button', { name: 'Agregar enlace manual' }));
  fireEvent.change(screen.getByLabelText('Enlace de Google Meet'), { target: { value: newMeet } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar enlace' }));

  await waitFor(() => expect(saveMeeting).toHaveBeenCalledWith(45, newMeet));
  await waitFor(() => expect(screen.getByRole('link', { name: 'Abrir reunión de Google Meet' })).toHaveAttribute('href', newMeet));
});

it('conserva el enlace visible cuando falla el guardado', async () => {
  vi.spyOn(appointmentsService, 'reconcileMeet').mockResolvedValue({ meet_estado: 'LISTO', meet_url: MEET });
  const saveMeeting = vi.spyOn(appointmentsService, 'meeting').mockRejectedValue(new Error('fallo de guardado'));
  render(<QueryClientProvider client={new QueryClient()}><VirtualMeeting appointment={{ ...appointment, meet_automatico_configurado: true, meet_estado: 'LISTO', puede_reconciliar_meet: true }} professional /></QueryClientProvider>);

  fireEvent.click(screen.getByRole('button', { name: 'Sincronizar enlace de Meet' }));
  await waitFor(() => expect(screen.getByRole('link', { name: 'Abrir reunión de Google Meet' })).toHaveAttribute('href', MEET));
  fireEvent.click(screen.getByRole('button', { name: 'Cambiar enlace' }));
  fireEvent.change(screen.getByLabelText('Enlace de Google Meet'), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar enlace' }));

  await waitFor(() => expect(saveMeeting).toHaveBeenCalledWith(45, null));
  expect(screen.getByRole('link', { name: 'Abrir reunión de Google Meet' })).toHaveAttribute('href', MEET);
  expect(screen.getByRole('button', { name: 'Guardar enlace' })).toBeInTheDocument();
});

it('consulta por POST mientras Meet está generándose, sin convertir el polling en otro intento', async () => {
  vi.useFakeTimers();
  const reconcile = vi.spyOn(appointmentsService, 'reconcileMeet').mockResolvedValue({ meet_estado: 'GENERANDO' });
  render(<QueryClientProvider client={new QueryClient()}><VirtualMeeting appointment={{ ...appointment, meet_automatico_configurado: true, meet_estado: 'GENERANDO', puede_reconciliar_meet: true }} professional /></QueryClientProvider>);

  await act(async () => {
    vi.advanceTimersByTime(FAMILY_MEETING_REFRESH_MS);
    await Promise.resolve();
  });
  expect(reconcile).toHaveBeenCalledWith(45, true);
});

it('sigue consultando cuando la sesión está en curso sin enlace y se detiene al recibirlo', () => {
  vi.useFakeTimers();
  const onRefresh = vi.fn();
  const client = new QueryClient();
  const tree = (meet_url: string | null) => <QueryClientProvider client={client}><VirtualMeeting appointment={{ ...appointment, estado_sesion: 'EN_CURSO', meet_url }} professional={false} onRefresh={onRefresh} /></QueryClientProvider>;
  const view = render(tree(null));
  expect(screen.getByText(/el botón para entrar aparecerá aquí/)).toBeInTheDocument();
  act(() => { vi.advanceTimersByTime(FAMILY_MEETING_REFRESH_MS); });
  expect(onRefresh).toHaveBeenCalledTimes(1);
  view.rerender(tree(MEET));
  expect(screen.getByRole('link', { name: 'Entrar a la reunión' })).toHaveAttribute('href', MEET);
  act(() => { vi.advanceTimersByTime(FAMILY_MEETING_REFRESH_MS); });
  expect(onRefresh).toHaveBeenCalledTimes(1);
});

it('con la sesión finalizada la familia ve que la reunión terminó y no hay enlace', () => {
  family({ estado_sesion: 'FINALIZADA', estado_reserva: 'COMPLETADA', meet_url: MEET });
  expect(screen.getByText('Esta reunión ya terminó.')).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});

it.each([
  [{ meet_url: null }, 'Agregar enlace manual'],
  [{ meet_url: MEET, meet_origen: 'MANUAL' as const }, 'Cambiar enlace'],
  [{ meet_url: MEET, meet_origen: 'AUTOMATICA' as const }, 'Usar otro enlace'],
])('ofrece la acción adecuada al enlace profesional', (value, label) => {
  render(<QueryClientProvider client={new QueryClient()}><VirtualMeeting appointment={{ ...appointment, ...value }} professional /></QueryClientProvider>);
  expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
  expect(screen.getByText('La familia verá el botón para entrar cuando inicies la sesión.')).toBeInTheDocument();
  expect(screen.queryByText(/configurado|en este entorno/i)).not.toBeInTheDocument();
});

it('por defecto muestra el enlace de apertura en VirtualMeeting profesional', () => {
  render(<QueryClientProvider client={new QueryClient()}><VirtualMeeting appointment={{ ...appointment, meet_url: MEET, meet_origen: 'AUTOMATICA' }} professional /></QueryClientProvider>);
  const link = screen.getByRole('link', { name: 'Abrir reunión de Google Meet' });
  expect(link).toHaveAttribute('href', MEET);
  expect(screen.getByText('La reunión de Google Meet está lista.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Usar otro enlace' })).toBeInTheDocument();
});

it('con showOpenLink=false oculta solo el enlace de apertura y conserva estado y controles', () => {
  render(<QueryClientProvider client={new QueryClient()}><VirtualMeeting appointment={{ ...appointment, meet_url: MEET, meet_origen: 'MANUAL' }} professional showOpenLink={false} /></QueryClientProvider>);
  expect(screen.queryByRole('link', { name: 'Abrir reunión de Google Meet' })).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Reunión virtual (Google Meet)' })).toBeInTheDocument();
  expect(screen.getByText('El enlace de Google Meet está guardado.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cambiar enlace' })).toBeInTheDocument();
});

it('en el bloque profesional con sesión EN_CURSO y meet_url válido indica que la familia ya puede entrar y conserva enlace y edición', () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <VirtualMeeting appointment={{ ...appointment, estado_sesion: 'EN_CURSO', meet_url: MEET, meet_origen: 'MANUAL' }} professional />
    </QueryClientProvider>,
  );
  expect(screen.getByText('La sesión está en curso. La familia ya puede entrar desde su agenda.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Abrir reunión de Google Meet' })).toHaveAttribute('href', MEET);
  expect(screen.getByRole('button', { name: 'Cambiar enlace' })).toBeInTheDocument();
});

it('en el bloque profesional con sesión EN_CURSO sin enlace indica que ya inició y conserva el estado de ausencia/error y controles', async () => {
  const onRefresh = vi.fn();
  const reconcile = vi.spyOn(appointmentsService, 'reconcileMeet').mockResolvedValue({ meet_estado: 'GENERANDO' });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <VirtualMeeting appointment={{ ...appointment, estado_sesion: 'EN_CURSO', meet_url: null, meet_automatico_configurado: true, meet_estado: 'FALLIDO', puede_reconciliar_meet: true }} professional onRefresh={onRefresh} />
    </QueryClientProvider>,
  );
  expect(screen.getByRole('status')).toHaveTextContent('No se pudo generar la reunión automática. Puedes volver a intentarlo o usar un enlace manual.');
  expect(screen.getByText('La sesión ya inició. La familia podrá entrar cuando haya un enlace disponible.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Agregar enlace manual' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar Meet automático' }));
  await waitFor(() => expect(reconcile).toHaveBeenCalledWith(45, false));
  await waitFor(() => expect(onRefresh).toHaveBeenCalledTimes(1));
});

it('en el bloque profesional fuera de EN_CURSO conserva el mensaje de espera para la familia', () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <VirtualMeeting appointment={{ ...appointment, estado_sesion: 'PROGRAMADA', meet_url: MEET }} professional />
    </QueryClientProvider>,
  );
  expect(screen.getByText('La familia verá el botón para entrar cuando inicies la sesión.')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Abrir reunión de Google Meet' })).toHaveAttribute('href', MEET);
});

it('antes de fecha_hora_fin el terapeuta puede preparar la sala y la familia entrar si está EN_CURSO', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-05T15:39:59Z'));

  const profView = render(
    <QueryClientProvider client={new QueryClient()}>
      <VirtualMeeting appointment={{ ...appointment, estado_sesion: 'PROGRAMADA', meet_url: MEET }} professional />
    </QueryClientProvider>,
  );
  expect(screen.getByRole('link', { name: 'Abrir reunión de Google Meet' })).toHaveAttribute('href', MEET);
  profView.unmount();

  family({ estado_sesion: 'EN_CURSO', meet_url: MEET });
  expect(screen.getByRole('link', { name: 'Entrar a la reunión' })).toHaveAttribute('href', MEET);
});

it.each([
  ['en el instante exacto de fecha_hora_fin', '2026-11-05T15:40:00Z'],
  ['después de fecha_hora_fin', '2026-11-05T15:45:00Z'],
])('cuando la cita no se inició y ya venció (%s) oculta Meet al terapeuta y a la familia', (_label, isoNow) => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(isoNow));
  const onRefresh = vi.fn();

  const profView = render(
    <QueryClientProvider client={new QueryClient()}>
      <VirtualMeeting appointment={{ ...appointment, estado_reserva: 'CONFIRMADA', estado_sesion: 'PROGRAMADA', meet_url: MEET }} professional onRefresh={onRefresh} />
    </QueryClientProvider>,
  );
  expect(screen.queryByRole('link', { name: 'Abrir reunión de Google Meet' })).not.toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Reunión virtual (Google Meet)' })).not.toBeInTheDocument();
  profView.unmount();

  family({ estado_reserva: 'CONFIRMADA', estado_sesion: 'PROGRAMADA', meet_url: MEET }, onRefresh);
  expect(screen.getByText('Esta reunión ya terminó.')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Entrar a la reunión' })).not.toBeInTheDocument();
  act(() => { vi.advanceTimersByTime(FAMILY_MEETING_REFRESH_MS * 2); });
  expect(onRefresh).not.toHaveBeenCalled();
});

it('mientras la sesión siga EN_CURSO después de fecha_hora_fin mantiene el enlace visible para terapeuta y familia', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-05T15:45:00Z'));

  const profView = render(
    <QueryClientProvider client={new QueryClient()}>
      <VirtualMeeting appointment={{ ...appointment, estado_reserva: 'CONFIRMADA', estado_sesion: 'EN_CURSO', meet_url: MEET }} professional />
    </QueryClientProvider>,
  );
  expect(screen.getByRole('link', { name: 'Abrir reunión de Google Meet' })).toHaveAttribute('href', MEET);
  profView.unmount();

  family({ estado_reserva: 'CONFIRMADA', estado_sesion: 'EN_CURSO', meet_url: MEET });
  expect(screen.getByRole('link', { name: 'Entrar a la reunión' })).toHaveAttribute('href', MEET);
  expect(screen.queryByText('Esta reunión ya terminó.')).not.toBeInTheDocument();
});

it('si la vista permanece abierta y cruza fecha_hora_fin sin iniciar, oculta Meet sin recargar; si está EN_CURSO, lo conserva', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-05T15:39:50Z'));

  const famProgramada = family({ estado_reserva: 'CONFIRMADA', estado_sesion: 'PROGRAMADA', meet_url: MEET });
  expect(screen.getByText('Tu terapeuta aún no inicia la reunión.')).toBeInTheDocument();
  act(() => { vi.advanceTimersByTime(10_000); });
  expect(screen.getByText('Esta reunión ya terminó.')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Entrar a la reunión' })).not.toBeInTheDocument();
  famProgramada.unmount();

  vi.setSystemTime(new Date('2026-11-05T15:39:50Z'));
  const profProgramada = render(
    <QueryClientProvider client={new QueryClient()}>
      <VirtualMeeting appointment={{ ...appointment, estado_reserva: 'CONFIRMADA', estado_sesion: 'PROGRAMADA', meet_url: MEET }} professional />
    </QueryClientProvider>,
  );
  expect(screen.getByRole('link', { name: 'Abrir reunión de Google Meet' })).toHaveAttribute('href', MEET);
  act(() => { vi.advanceTimersByTime(10_000); });
  expect(screen.queryByRole('link', { name: 'Abrir reunión de Google Meet' })).not.toBeInTheDocument();
  profProgramada.unmount();

  vi.setSystemTime(new Date('2026-11-05T15:39:50Z'));
  family({ estado_reserva: 'CONFIRMADA', estado_sesion: 'EN_CURSO', meet_url: MEET });
  act(() => { vi.advanceTimersByTime(10_000); });
  expect(screen.getByRole('link', { name: 'Entrar a la reunión' })).toHaveAttribute('href', MEET);
});
