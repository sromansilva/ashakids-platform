import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '@/modules/auth/application/AuthContext';
import { ApiError } from '@/core/api/client';
import { AdminCitas } from '@/modules/admin/presentation/AdminModulosGenerales/AdminCitas';
import { appointmentsService, sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import type { Appointment, Report } from '@/modules/clinica/domain/clinical';
import { useAppointments } from '@/shared/application/hooks/useAppointments';

vi.mock('@/shared/application/hooks/useAppointments', () => ({ useAppointments: vi.fn() }));
const MEET = 'https://meet.google.com/abc-defg-hij';
const appointment = (
  id: number,
  therapist: number,
  modality: Appointment['modalidad'],
  start: string,
  status: Appointment['estado_reserva'] = 'CONFIRMADA',
  sessionId: number | null = null,
): Appointment => ({
  id_reserva: id,
  id_paciente: id + 100,
  id_terapeuta: therapist,
  id_tratamiento: null,
  tipo_cita: 'TERAPIA',
  paciente_nombre: `Paciente ${id}`,
  terapeuta_nombre: `Terapeuta ${therapist}`,
  fecha_hora_inicio: start,
  fecha_hora_fin: new Date(Date.parse(start) + 40 * 60000).toISOString(),
  modalidad: modality,
  localizacion: null,
  estado_reserva: status,
  fecha_creacion: start,
  id_sesion: sessionId,
  estado_sesion: sessionId ? 'FINALIZADA' : null,
  meet_url: null,
  meet_origen: null,
  reunion_disponible: false,
});

const adminAuth = {
  user: {
    id_usuario: 901,
    email: 'admin@example.test',
    nombres: 'Admin',
    apellidos: 'Test',
    codigo_usuario: 'ADMIN-901',
    rol: 'ADMIN',
    roles: ['ADMIN'],
    activo: true,
  },
  role: 'ADMIN',
  isAuthenticated: true,
  isLoading: false,
  login: vi.fn(),
  verify2fa: vi.fn(),
  logout: vi.fn(),
  refreshUser: vi.fn(),
};

function setAppointments(rows: Appointment[]) {
  vi.mocked(useAppointments).mockReturnValue({ query: {
    data: rows, isPending: false, error: null, refetch: vi.fn(),
  } } as never);
}

function renderAdminCitas() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AuthContext.Provider value={adminAuth as never}>
          <AdminCitas />
        </AuthContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function report(status: Report['estado_reporte']): Report {
  return {
    id_reporte_sesion: 9001,
    id_sesion: 77,
    fecha_creacion: '2026-10-12T15:45:00Z',
    estado_reporte: status,
    id_usuario_firma: status === 'FIRMADO' ? 20 : null,
    fecha_firma: status === 'FIRMADO' ? '2026-10-12T16:00:00Z' : null,
    firmado_por: status === 'FIRMADO' ? 'Terapeuta Demo' : null,
    observaciones_iniciales: status === 'FIRMADO' ? 'Observación firmada' : 'Texto privado de borrador',
    objetivos_trabajados: 'Objetivos de prueba',
    nivel_ayuda: '2',
    proximos_pasos: 'Continuar ejercicios',
  };
}

beforeEach(() => {
  setAppointments([
    appointment(1, 10, 'VIRTUAL', '2026-10-12T04:59:59Z'), // 11 octubre Lima
    appointment(2, 10, 'VIRTUAL', '2026-10-12T05:00:00Z'), // inicio del día12
    appointment(3, 10, 'PRESENCIAL', '2026-10-12T12:00:00Z'),
    appointment(4, 20, 'VIRTUAL', '2026-10-12T13:00:00Z'),
    appointment(5, 10, 'VIRTUAL', '2026-10-13T04:59:59Z', 'CANCELADA'), // final día12
    appointment(6, 10, 'VIRTUAL', '2026-10-13T05:00:00Z'), // inicio día13
  ]);
});

afterEach(() => vi.restoreAllMocks());

it('combina terapeuta, modalidad, fecha de Lima y estado; limpia todos los filtros', () => {
  renderAdminCitas();
  fireEvent.change(screen.getByLabelText('Terapeuta'), { target: { value: '10' } });
  fireEvent.change(screen.getByLabelText('Modalidad'), { target: { value: 'VIRTUAL' } });
  fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-10-12' } });
  fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-10-12' } });
  expect(screen.getByText('Mostrando 2 de 6 citas.')).toBeInTheDocument();
  expect(screen.getByText('Paciente 2')).toBeInTheDocument();
  expect(screen.getByText('Paciente 5')).toBeInTheDocument();
  for (const id of [1, 3, 4, 6]) expect(screen.queryByText(`Paciente ${id}`)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /^confirmada$/i }));
  expect(screen.getByText('Mostrando 1 de 6 citas.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
  expect(screen.getByText('Mostrando 6 de 6 citas.')).toBeInTheDocument();
  expect(screen.getByLabelText('Desde')).toHaveValue('');
});

it('avisa rangos invertidos y permite filtrar sin fecha final', () => {
  renderAdminCitas();
  fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-10-13' } });
  expect(screen.getByText('Mostrando 1 de 6 citas.')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-10-12' } });
  expect(screen.getByRole('alert')).toHaveTextContent('La fecha hasta');
  expect(screen.queryByText('Paciente 6')).not.toBeInTheDocument();
});

it('conserva el detalle informativo y no carga información operativa de sesión', () => {
  setAppointments([{ ...appointment(1, 10, 'VIRTUAL', '2026-10-12T04:59:59Z'), meet_url: MEET, reunion_disponible: true }]);
  const reportRead = vi.spyOn(sessionsService, 'report');
  const sessionRead = vi.spyOn(sessionsService, 'get').mockRejectedValue(new Error('GET sesión no permitido'));
  const planRead = vi.spyOn(sessionsService, 'plan').mockRejectedValue(new Error('GET plan no permitido'));
  const appointmentRead = vi.spyOn(appointmentsService, 'get').mockRejectedValue(new Error('GET detalle cita no permitido'));
  renderAdminCitas();
  for (const name of ['Crear cita', 'Reprogramar cita', 'Cancelar cita']) expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
  fireEvent.click(screen.getAllByRole('button', { name: 'Detalle' })[0]);
  const dialog = screen.getByRole('dialog', { name: 'Detalle de cita' });
  expect(within(dialog).getByText('Información de la cita')).toBeInTheDocument();
  expect(within(dialog).getByText('Paciente 1')).toBeInTheDocument();
  expect(within(dialog).getByText(/todavía no hay reporte/i)).toBeInTheDocument();
  expect(within(dialog).queryByText(MEET)).not.toBeInTheDocument();
  expect(within(dialog).queryByRole('link', { name: /Meet/i })).not.toBeInTheDocument();
  expect(within(dialog).queryByRole('button', { name: /Iniciar|Finalizar|Plan|Meet|Audio|Micrófono|Guardar|Firmar/i })).not.toBeInTheDocument();
  expect(reportRead).not.toHaveBeenCalled();
  expect(sessionRead).not.toHaveBeenCalled();
  expect(planRead).not.toHaveBeenCalled();
  expect(appointmentRead).not.toHaveBeenCalled();
});

it('consulta y muestra solo el reporte firmado de una cita con sesión registrada', async () => {
  setAppointments([appointment(77, 10, 'VIRTUAL', '2026-10-12T12:00:00Z', 'COMPLETADA', 77)]);
  const reportRead = vi.spyOn(sessionsService, 'report').mockResolvedValue(report('FIRMADO'));
  const sessionRead = vi.spyOn(sessionsService, 'get').mockRejectedValue(new Error('GET sesión no permitido'));
  const planRead = vi.spyOn(sessionsService, 'plan').mockRejectedValue(new Error('GET plan no permitido'));
  const appointmentRead = vi.spyOn(appointmentsService, 'get').mockRejectedValue(new Error('GET detalle cita no permitido'));
  renderAdminCitas();

  fireEvent.click(screen.getByRole('button', { name: 'Detalle' }));
  const dialog = screen.getByRole('dialog', { name: 'Detalle de cita' });
  expect(await within(dialog).findByText('Observación firmada')).toBeInTheDocument();
  expect(within(dialog).getByRole('button', { name: 'Descargar reporte PDF' })).toBeInTheDocument();
  expect(within(dialog).queryByRole('button', { name: /Iniciar|Finalizar|Plan|Meet|Audio|Micrófono|Guardar|Firmar/i })).not.toBeInTheDocument();
  expect(reportRead.mock.calls[0]?.[0]).toBe(77);
  expect(sessionRead).not.toHaveBeenCalled();
  expect(planRead).not.toHaveBeenCalled();
  expect(appointmentRead).not.toHaveBeenCalled();
});

it('oculta el contenido de reportes borrador', async () => {
  setAppointments([appointment(77, 10, 'VIRTUAL', '2026-10-12T12:00:00Z', 'COMPLETADA', 77)]);
  vi.spyOn(sessionsService, 'report').mockResolvedValue(report('BORRADOR'));
  renderAdminCitas();

  fireEvent.click(screen.getByRole('button', { name: 'Detalle' }));
  const dialog = screen.getByRole('dialog', { name: 'Detalle de cita' });
  expect(await within(dialog).findByText(/Aún no hay un reporte firmado disponible/i)).toBeInTheDocument();
  expect(within(dialog).queryByText('Texto privado de borrador')).not.toBeInTheDocument();
  expect(within(dialog).queryByRole('button', { name: 'Descargar reporte PDF' })).not.toBeInTheDocument();
});

it('presenta con claridad el 404 de un reporte aún no firmado', async () => {
  setAppointments([appointment(77, 10, 'VIRTUAL', '2026-10-12T12:00:00Z', 'COMPLETADA', 77)]);
  vi.spyOn(sessionsService, 'report').mockRejectedValue(new ApiError('El reporte no está disponible para consulta administrativa.', 404));
  renderAdminCitas();

  fireEvent.click(screen.getByRole('button', { name: 'Detalle' }));
  const dialog = screen.getByRole('dialog', { name: 'Detalle de cita' });
  expect(await within(dialog).findByText(/Aún no hay un reporte firmado disponible/i)).toBeInTheDocument();
  expect(within(dialog).queryByText(/No está disponible para consulta administrativa/)).not.toBeInTheDocument();
  expect(within(dialog).queryByRole('button', { name: 'Descargar reporte PDF' })).not.toBeInTheDocument();
});
