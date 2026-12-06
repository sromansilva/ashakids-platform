import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AdminUsuarios } from '@/modules/admin/presentation/AdminModulosGenerales/AdminUsuarios';

const fixtures = vi.hoisted(() => ({
  submit: vi.fn(),
  user: {
    id_usuario: 7,
    nombres: 'Lucía',
    apellidos: 'Pérez',
    codigo_usuario: 'a00007',
    roles: ['PADRE'],
    email: 'lucia@example.test',
    activo: true,
  },
}));

vi.mock('@/shared/application/hooks/useRemoteData', () => ({
  useRemote: (query: readonly unknown[]) => ({
    data: query[0] === 'users' ? { items: [fixtures.user], total: 1 } : {},
    isLoading: false,
    isPending: false,
    error: null,
    refetch: vi.fn(),
  }),
  useWrite: () => ({ submit: fixtures.submit, isPending: false, error: null }),
}));

vi.mock('@/modules/clinica/infrastructure/clinicalService', () => ({
  usersService: { list: vi.fn(), get: vi.fn(), edit: vi.fn(), create: vi.fn() },
}));

vi.mock('@/modules/auth/application/useAuth', () => ({
  useAuth: () => ({ user: { id_usuario: 99, codigo_usuario: 'admin-test' } }),
}));

function renderUsers() {
  return render(
    <MemoryRouter>
      <AdminUsuarios />
    </MemoryRouter>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  fixtures.user.activo = true;
});

it('traps focus in the user detail modal and returns it to the opener on Escape', async () => {
  renderUsers();
  const opener = screen.getAllByRole('button', { name: 'Ver usuario Lucía Pérez' })[0];
  opener.focus();
  fireEvent.click(opener);

  const dialog = await screen.findByRole('dialog', { name: 'Detalles del usuario' });
  const close = screen.getByRole('button', { name: 'Cerrar' });
  await waitFor(() => expect(close).toHaveFocus());

  fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
  expect(close).toHaveFocus();
  fireEvent.keyDown(close, { key: 'Tab' });
  expect(close).toHaveFocus();

  fireEvent.keyDown(dialog, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(opener).toHaveFocus();
});

it('confirms account deactivation in an accessible dialog and returns focus on cancel', async () => {
  renderUsers();
  const opener = screen.getAllByRole('button', { name: 'Desactivar la cuenta de Lucía Pérez' })[0];
  fireEvent.click(opener);

  const dialog = await screen.findByRole('alertdialog', { name: 'Desactivar cuenta' });
  const cancel = screen.getByRole('button', { name: 'Cancelar' });
  const confirm = screen.getByRole('button', { name: 'Desactivar cuenta' });
  await waitFor(() => expect(cancel).toHaveFocus());
  expect(dialog).toHaveAccessibleDescription(/se cerrarán sus sesiones abiertas/i);

  fireEvent.keyDown(cancel, { key: 'Tab', shiftKey: true });
  expect(confirm).toHaveFocus();
  fireEvent.keyDown(confirm, { key: 'Tab' });
  expect(cancel).toHaveFocus();

  fireEvent.click(cancel);
  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  expect(fixtures.submit).not.toHaveBeenCalled();
  expect(opener).toHaveFocus();
});

it('confirms account activation and submits the selected user id', async () => {
  fixtures.user.activo = false;
  renderUsers();
  const opener = screen.getAllByRole('button', { name: 'Activar la cuenta de Lucía Pérez' })[0];
  fireEvent.click(opener);

  expect(await screen.findByRole('alertdialog', { name: 'Activar cuenta' })).toHaveAccessibleDescription(/podrá ingresar nuevamente/i);
  fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }));

  await waitFor(() => expect(fixtures.submit).toHaveBeenCalledWith(7));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
});
