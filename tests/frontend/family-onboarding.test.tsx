import { beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '@/modules/auth/application/AuthContext';
import type { SemanticRole, User } from '@/modules/auth/domain/auth';
import type { Patient, Appointment } from '@/modules/clinica/domain/clinical';
import { patientsService, clinicaService, appointmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import { FamilyOnboarding } from '@/modules/padre/presentation/dashboard/FamilyOnboarding';

const mockChild: Patient = {
  id_paciente: 42,
  id_tutor: 1,
  nombres_paciente: 'Mateo',
  apellidos_paciente: 'García',
  fecha_nacimiento: '2019-05-15',
  sexo: 'Masculino',
  activo: true,
  fecha_registro: '2026-01-10',
};

function renderComponent() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  const user: User = {
    id_usuario: 1,
    codigo_usuario: 'P0001',
    nombres: 'Familia',
    apellidos: 'García',
    email: 'familia@example.com',
    rol: 'PADRE',
    roles: ['PADRE'],
    activo: true,
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AuthContext.Provider
          value={{
            user,
            role: 'PADRE' as SemanticRole,
            isAuthenticated: true,
            isLoading: false,
            login: vi.fn(),
            logout: vi.fn(),
            refreshUser: vi.fn(),
          }}
        >
          <FamilyOnboarding />
        </AuthContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

it('sin hijos -> paso 1 actual, pasos 2 y 3 bloqueados con aviso explicativo', async () => {
  vi.spyOn(patientsService, 'list').mockResolvedValue({ items: [], total: 0 });

  renderComponent();

  // Encabezado principal y progreso inicial
  expect(await screen.findByRole('heading', { name: 'Tus primeros pasos en ASHA' })).toBeInTheDocument();
  expect(screen.getByText('0 de 3 completados')).toBeInTheDocument();

  // Paso 1 activo
  const step1 = screen.getByRole('listitem', { current: 'step' });
  expect(within(step1).getByRole('heading', { name: 'Registra a tu hijo o hija' })).toBeInTheDocument();
  expect(within(step1).getByRole('button', { name: 'Registrar hijo' })).toBeInTheDocument();

  // Pasos 2 y 3 bloqueados
  const blockedButtons = screen.getAllByRole('button', { name: 'Primero registra a tu hijo' });
  expect(blockedButtons).toHaveLength(2);
  blockedButtons.forEach((btn) => {
    expect(btn).toBeDisabled();
  });
});

it('con hijo sin cita ni permiso -> se puede agendar sin autorizar la voz (paso opcional)', async () => {
  vi.spyOn(patientsService, 'list').mockResolvedValue({ items: [mockChild], total: 1 });
  vi.spyOn(clinicaService, 'getConsent').mockResolvedValue({
    id_paciente: 42,
    consentido: false,
    estado: 'NO_SOLICITADO',
    tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA',
    fecha_concesion: null,
  });
  vi.spyOn(appointmentsService, 'list').mockResolvedValue({ items: [], total: 0 });

  renderComponent();

  expect(await screen.findByRole('heading', { name: 'Tus primeros pasos en ASHA' })).toBeInTheDocument();
  expect(await screen.findByText('1 de 3 completados')).toBeInTheDocument();
  const step2 = screen.getByRole('listitem', { current: 'step' });
  expect(within(step2).getByRole('heading', { name: 'Agenda la primera cita de Mateo' })).toBeInTheDocument();
  expect(await within(step2).findByRole('button', { name: 'Agendar cita' })).toBeEnabled();

  const stepItems = screen.getAllByRole('listitem');
  expect(within(stepItems[2]).getByText('Opcional')).toBeInTheDocument();
  expect(within(stepItems[2]).getByText(/No es necesario para agendar/)).toBeInTheDocument();
  expect(await within(stepItems[2]).findByRole('button', { name: /Decidir sobre la voz/ })).toBeInTheDocument();
});

it('la cita existente se reconoce aunque se haya rechazado la voz', async () => {
  vi.spyOn(patientsService, 'list').mockResolvedValue({ items: [mockChild], total: 1 });
  vi.spyOn(clinicaService, 'getConsent').mockResolvedValue({
    id_paciente: 42,
    consentido: false,
    estado: 'REVOCADO',
    tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA',
    fecha_concesion: null,
  });
  vi.spyOn(appointmentsService, 'list').mockResolvedValue({
    items: [{
      id_reserva: 10, id_paciente: 42, id_terapeuta: 2, id_tratamiento: null, tipo_cita: 'INTRODUCTORIA',
      paciente_nombre: 'Mateo García', terapeuta_nombre: 'Lic. Especialista', id_sesion: null,
      estado_reserva: 'CONFIRMADA', fecha_creacion: '2026-01-16T12:00:00Z', fecha_hora_inicio: '2026-01-20T10:00:00Z',
      fecha_hora_fin: '2026-01-20T10:45:00Z', modalidad: 'VIRTUAL', localizacion: 'La reunión será mediante Google Meet.',
    } as Appointment],
    total: 1,
  });

  renderComponent();

  expect(await screen.findByRole('heading', { name: 'Su primera cita está agendada' })).toBeInTheDocument();
});

it('una cita ya atendida no vuelve a decir que te esperamos', async () => {
  vi.spyOn(patientsService, 'list').mockResolvedValue({ items: [mockChild], total: 1 });
  vi.spyOn(clinicaService, 'getConsent').mockResolvedValue({
    id_paciente: 42,
    consentido: true,
    estado: 'CONCEDIDO',
    tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA',
    fecha_concesion: null,
  });
  vi.spyOn(appointmentsService, 'list').mockResolvedValue({
    items: [{
      id_reserva: 10, id_paciente: 42, id_terapeuta: 2, id_tratamiento: null, tipo_cita: 'INTRODUCTORIA',
      paciente_nombre: 'Mateo García', terapeuta_nombre: 'Lic. Especialista', id_sesion: null,
      estado_reserva: 'COMPLETADA', fecha_creacion: '2026-01-16T12:00:00Z', fecha_hora_inicio: '2026-01-20T10:00:00Z',
      fecha_hora_fin: '2026-01-20T10:45:00Z', modalidad: 'VIRTUAL', localizacion: 'La reunión será mediante Google Meet.',
    } as Appointment],
    total: 1,
  });

  renderComponent();

  expect(await screen.findByRole('heading', { name: 'Mateo ya tuvo su primera cita' })).toBeInTheDocument();
  expect(screen.queryByText(/Te esperamos/)).not.toBeInTheDocument();
});

it('si falla la consulta del permiso muestra «No pudimos consultar el permiso» con Reintentar', async () => {
  vi.spyOn(patientsService, 'list').mockResolvedValue({ items: [mockChild], total: 1 });
  vi.spyOn(clinicaService, 'getConsent').mockRejectedValue(new Error('fallo'));
  vi.spyOn(appointmentsService, 'list').mockResolvedValue({ items: [], total: 0 });

  renderComponent();

  const alert = await screen.findByText('No pudimos consultar el permiso.');
  expect(alert).toBeInTheDocument();
  expect(await screen.findByRole('button', { name: 'Reintentar consulta de permiso de voz' })).toBeInTheDocument();
  expect(screen.queryByText(/Sin autorización/i)).not.toBeInTheDocument();
});

it('todo completo -> mensaje final y descarte en localStorage por id de hijo', async () => {
  vi.spyOn(patientsService, 'list').mockResolvedValue({ items: [mockChild], total: 1 });
  vi.spyOn(clinicaService, 'getConsent').mockResolvedValue({
    id_paciente: 42,
    consentido: true,
    estado: 'CONCEDIDO',
    tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA',
    fecha_concesion: null,
  });
  vi.spyOn(appointmentsService, 'list').mockResolvedValue({
    items: [{
      id_reserva: 10, id_paciente: 42, id_terapeuta: 2, id_tratamiento: null, tipo_cita: 'INTRODUCTORIA',
      paciente_nombre: 'Mateo García', terapeuta_nombre: 'Lic. Especialista', id_sesion: null,
      estado_reserva: 'CONFIRMADA', fecha_creacion: '2026-01-16T12:00:00Z', fecha_hora_inicio: '2026-01-20T10:00:00Z',
      fecha_hora_fin: '2026-01-20T10:45:00Z', modalidad: 'VIRTUAL', localizacion: 'La reunión será mediante Google Meet.',
    } as Appointment],
    total: 1,
  });

  renderComponent();

  expect(await screen.findByRole('heading', { name: 'Su primera cita está agendada' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar aviso de primeros pasos' }));

  await waitFor(() => {
    expect(localStorage.getItem('ashakids:onboarding-dismissed:42')).toBe('true');
    expect(screen.queryByRole('heading', { name: 'Su primera cita está agendada' })).not.toBeInTheDocument();
  });
});

it('con el aviso cerrado en localStorage no se hace ninguna petición a /citas ni a consentimientos', async () => {
  localStorage.setItem('ashakids:onboarding-dismissed:42', 'true');
  const consentSpy = vi.spyOn(clinicaService, 'getConsent');
  const appointmentsSpy = vi.spyOn(appointmentsService, 'list');
  vi.spyOn(patientsService, 'list').mockResolvedValue({ items: [mockChild], total: 1 });

  renderComponent();

  // El componente devuelve null inmediatamente y no debe renderizar el onboarding ni las consultas
  await waitFor(() => {
    expect(screen.queryByRole('heading', { name: 'Tus primeros pasos en ASHA' })).not.toBeInTheDocument();
  });
  expect(screen.queryByRole('heading', { name: '¡Todo listo! Te esperamos en la sesión introductoria' })).not.toBeInTheDocument();

  expect(consentSpy).not.toHaveBeenCalled();
  expect(appointmentsSpy).not.toHaveBeenCalled();
});
