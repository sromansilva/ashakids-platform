import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { AuthContext } from '@/modules/auth/application/AuthContext';
import type { Session } from '@/modules/clinica/domain/clinical';
import { sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import { PatientClinicalHistory } from '@/modules/terapeuta/presentation/TerapeutaPacientes/PatientClinicalHistory';
import { expect, it, vi } from 'vitest';

vi.mock('@/modules/clinica/infrastructure/clinicalService', () => ({
  sessionsService: { list: vi.fn() },
}));

const patientId = 42;

function session(id: number, ownerId: number, reportAvailable: boolean): Session {
  return {
    id_sesion: id,
    id_reserva: id + 1000,
    cita: {
      id_reserva: id + 1000,
      id_paciente: ownerId,
      id_terapeuta: 9,
      id_tratamiento: null,
      tipo_cita: 'TERAPIA',
      paciente_nombre: ownerId === patientId ? 'Paciente seleccionado' : 'Otro paciente',
      terapeuta_nombre: 'Terapeuta de prueba',
      id_sesion: id,
      fecha_hora_inicio: '2026-11-20T15:00:00.000Z',
      fecha_hora_fin: '2026-11-20T15:45:00.000Z',
      modalidad: 'PRESENCIAL',
      localizacion: 'Consultorio',
      estado_reserva: 'COMPLETADA',
      fecha_creacion: '2026-11-19T15:00:00.000Z',
    },
    reporte_disponible: reportAvailable,
    fecha_hora_inicio_real: null,
    fecha_hora_fin_real: null,
    asistencia: 'ASISTIO',
    estado_sesion: 'FINALIZADA',
  };
}

it('requests the selected patient and never renders another patient’s session in reports', async () => {
  vi.mocked(sessionsService.list).mockResolvedValue({
    items: [session(701, patientId, true), session(702, 77, true), session(703, patientId, false)],
    total: 3,
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const user = {
    id_usuario: 1,
    codigo_usuario: 'therapist-test',
    nombres: 'Terapeuta',
    apellidos: 'Prueba',
    rol: 'TERAPEUTA' as const,
    roles: ['TERAPEUTA' as const],
    activo: true,
    email: 'therapist@example.invalid',
  };

  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={{
        user,
        role: 'TERAPEUTA',
        isAuthenticated: true,
        isLoading: false,
        login: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
      }}>
        <PatientClinicalHistory patientId={patientId} mode="reports" />
      </AuthContext.Provider>
    </QueryClientProvider>,
  );

  expect(await screen.findByText('Sesión #701')).toBeInTheDocument();
  expect(screen.queryByText('Sesión #702')).not.toBeInTheDocument();
  expect(screen.queryByText('Sesión #703')).not.toBeInTheDocument();
  expect(sessionsService.list).toHaveBeenCalledWith(
    { id_paciente: patientId, limit: 100, offset: 0 },
    expect.any(AbortSignal),
  );
});
