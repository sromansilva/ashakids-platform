import { afterEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext } from '@/modules/auth/application/AuthContext';
import { treatmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import type { Patient } from '@/modules/clinica/domain/clinical';
import { PatientEditor } from '@/modules/admin/presentation/AdminModulosGenerales/PatientEditor';

const patient: Patient = {
  id_paciente: 12,
  id_tutor: 3,
  nombres_paciente: 'Mateo',
  apellidos_paciente: 'Mendoza',
  fecha_nacimiento: '2020-05-10',
  sexo: 'Masculino',
  activo: true,
  fecha_registro: '2026-01-01T00:00:00.000Z',
};

afterEach(() => vi.restoreAllMocks());

it('el editor ADMIN conserva la edición personal y no consulta planes clínicos', () => {
  const treatmentRead = vi.spyOn(treatmentsService, 'list');
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={{
        user: { id_usuario: 1, email: 'admin@example.test', nombres: 'Admin', apellidos: 'Test', codigo_usuario: 'A1', rol: 'ADMIN', roles: ['ADMIN'], activo: true },
        role: 'ADMIN', isAuthenticated: true, isLoading: false, login: vi.fn(), verify2fa: vi.fn(), logout: vi.fn(), refreshUser: vi.fn(),
      } as never}>
        <PatientEditor patient={patient} close={vi.fn()} />
      </AuthContext.Provider>
    </QueryClientProvider>,
  );

  expect(screen.getByText('Actualiza los datos personales del paciente.')).toBeInTheDocument();
  expect(screen.getByDisplayValue('Mateo')).toBeInTheDocument();
  expect(screen.getByDisplayValue('Mendoza')).toBeInTheDocument();
  expect(screen.queryByText(/Planes del profesional|Sin plan publicado/)).not.toBeInTheDocument();
  expect(treatmentRead).not.toHaveBeenCalled();
});
