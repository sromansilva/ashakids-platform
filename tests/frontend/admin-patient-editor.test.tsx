import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext } from '@/modules/auth/application/AuthContext';
import { patientsService, treatmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import { adminService } from '@/modules/admin/infrastructure/adminService';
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

function renderPatientEditor(active = true) {
  const close = vi.fn();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  function Harness() {
    const [open, setOpen] = useState(true);
    return open
      ? <PatientEditor patient={{ ...patient, activo: active }} close={() => { close(); setOpen(false); }} />
      : <p>Editor cerrado</p>;
  }

  const view = render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={{
        user: { id_usuario: 1, email: 'admin@example.test', nombres: 'Admin', apellidos: 'Test', codigo_usuario: 'A1', rol: 'ADMIN', roles: ['ADMIN'], activo: true },
        role: 'ADMIN', isAuthenticated: true, isLoading: false, login: vi.fn(), verify2fa: vi.fn(), logout: vi.fn(), refreshUser: vi.fn(),
      } as never}>
        <Harness />
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
  return { close, ...view };
}

it('el editor ADMIN conserva la edición personal y no consulta planes clínicos', () => {
  const treatmentRead = vi.spyOn(treatmentsService, 'list');
  renderPatientEditor();

  expect(screen.getByText('Actualiza los datos personales del paciente.')).toBeInTheDocument();
  expect(screen.getByDisplayValue('Mateo')).toBeInTheDocument();
  expect(screen.getByDisplayValue('Mendoza')).toBeInTheDocument();
  expect(screen.queryByText(/Planes del profesional|Sin plan publicado/)).not.toBeInTheDocument();
  expect(treatmentRead).not.toHaveBeenCalled();
});

it('explica que la baja conserva el historial y permite cancelar con teclado sin salir del editor', async () => {
  const deactivate = vi.spyOn(patientsService, 'deactivate').mockResolvedValue({ ...patient, activo: false });
  const { close } = renderPatientEditor(true);
  const opener = screen.getByRole('button', { name: 'Dar de baja' });
  opener.focus();
  fireEvent.click(opener);

  const dialog = await screen.findByRole('alertdialog', { name: 'Confirmar baja del paciente' });
  expect(dialog).toHaveAccessibleDescription(/expediente e historial se conservarán; esta acción no elimina datos/i);
  const cancel = within(dialog).getByRole('button', { name: 'Cancelar' });
  const confirm = within(dialog).getByRole('button', { name: 'Confirmar baja' });
  await waitFor(() => expect(cancel).toHaveFocus());
  expect(cancel).toHaveClass('focus:outline');

  fireEvent.keyDown(cancel, { key: 'Tab', shiftKey: true });
  expect(confirm).toHaveFocus();
  fireEvent.keyDown(confirm, { key: 'Tab' });
  expect(cancel).toHaveFocus();
  fireEvent.keyDown(cancel, { key: 'Escape' });

  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  expect(screen.getByRole('dialog', { name: 'Perfil del paciente' })).toBeInTheDocument();
  expect(opener).toHaveFocus();
  expect(deactivate).not.toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();
});

it('cancela la baja con el botón Cancelar y devuelve el foco al botón invocador', async () => {
  const deactivate = vi.spyOn(patientsService, 'deactivate').mockResolvedValue({ ...patient, activo: false });
  const { close } = renderPatientEditor(true);
  const opener = screen.getByRole('button', { name: 'Dar de baja' });
  opener.focus();
  fireEvent.click(opener);

  const dialog = await screen.findByRole('alertdialog', { name: 'Confirmar baja del paciente' });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  expect(opener).toHaveFocus();
  expect(deactivate).not.toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();
});

it('cancela también al pulsar el fondo del diálogo', async () => {
  const deactivate = vi.spyOn(patientsService, 'deactivate').mockResolvedValue({ ...patient, activo: false });
  const { close } = renderPatientEditor(true);
  const opener = screen.getByRole('button', { name: 'Dar de baja' });
  opener.focus();
  fireEvent.click(opener);

  const dialog = await screen.findByRole('alertdialog', { name: 'Confirmar baja del paciente' });
  const backdrop = dialog.parentElement;
  expect(backdrop).not.toBeNull();
  fireEvent.mouseDown(backdrop!);

  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  expect(opener).toHaveFocus();
  expect(deactivate).not.toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();
});

it('envía la baja confirmada y cierra el editor cuando termina correctamente', async () => {
  const deactivate = vi.spyOn(patientsService, 'deactivate').mockResolvedValue({ ...patient, activo: false });
  const { close } = renderPatientEditor(true);
  fireEvent.click(screen.getByRole('button', { name: 'Dar de baja' }));

  fireEvent.click(await screen.findByRole('button', { name: 'Confirmar baja' }));

  await waitFor(() => expect(deactivate).toHaveBeenCalledWith(patient.id_paciente));
  await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
  expect(await screen.findByText('Editor cerrado')).toBeInTheDocument();
});

it('anuncia el error dentro del diálogo y permite volver a intentar o cancelar', async () => {
  const deactivate = vi.spyOn(patientsService, 'deactivate').mockRejectedValue(new Error('No se pudo dar de baja'));
  const { close } = renderPatientEditor(true);
  const opener = screen.getByRole('button', { name: 'Dar de baja' });
  fireEvent.click(opener);

  const dialog = await screen.findByRole('alertdialog', { name: 'Confirmar baja del paciente' });
  const confirm = within(dialog).getByRole('button', { name: 'Confirmar baja' });
  fireEvent.click(confirm);

  expect(await within(dialog).findByRole('alert')).toHaveTextContent('No se pudo dar de baja');
  expect(await within(dialog).findByRole('button', { name: 'Cancelar' })).toHaveFocus();
  expect(confirm).toBeEnabled();
  expect(dialog).toBeInTheDocument();
  expect(deactivate).toHaveBeenCalledWith(patient.id_paciente);
  expect(close).not.toHaveBeenCalled();
});

it('confirma la reactivación y cierra el editor cuando termina correctamente', async () => {
  const reactivate = vi.spyOn(adminService, 'reactivarHijo').mockResolvedValue({ message: 'Paciente reactivado con éxito' });
  const { close } = renderPatientEditor(false);
  fireEvent.click(screen.getByRole('button', { name: 'Reactivar paciente' }));

  fireEvent.click(await screen.findByRole('button', { name: 'Confirmar reactivación' }));

  await waitFor(() => expect(reactivate).toHaveBeenCalledWith(patient.id_paciente));
  await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
  expect(await screen.findByText('Editor cerrado')).toBeInTheDocument();
});
