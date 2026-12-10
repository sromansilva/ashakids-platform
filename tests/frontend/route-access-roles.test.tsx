import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '@/modules/auth/application/AuthContext';
import type { SemanticRole } from '@/modules/auth/domain/auth';
import { RouteAccess } from '@/core/router/RouteAccess';
import { AdminDashboardPage } from '@/modules/admin/presentation/DashboardPage';
import { TerapeutaDashboardPage } from '@/modules/terapeuta/presentation/DashboardPage';

vi.mock('@/modules/admin/presentation/AdminPanel', () => ({
  AdminPanel: () => <div>Panel de administración</div>,
}));

vi.mock('@/modules/terapeuta/presentation/TerapeutaHome', () => ({
  TerapeutaHome: () => <div>Panel de terapeuta</div>,
}));

const renderDashboard = (path: string, role: SemanticRole, roles: SemanticRole[]) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={{
        user: {
          id_usuario: 1,
          codigo_usuario: 'u',
          nombres: 'A',
          apellidos: 'B',
          email: 'a@example.invalid',
          activo: true,
          rol: role,
          roles,
        },
        role,
        isAuthenticated: true,
        isLoading: false,
        login: vi.fn(),
        verify2fa: vi.fn(),
        logout: vi.fn(),
        refreshUser: vi.fn(),
      }}>
        <RouteAccess>
          <Routes>
            <Route path="/admin" element={<AdminDashboardPage go={vi.fn()} />} />
            <Route path="/terapeuta" element={<TerapeutaDashboardPage go={vi.fn()} />} />
            <Route path="/terapeuta/mensajes" element={<div>Mensajes de terapeuta</div>} />
          </Routes>
        </RouteAccess>
      </AuthContext.Provider>
    </MemoryRouter>,
  );

it('permite a ADMIN entrar a /admin pero lo bloquea en rutas de TERAPEUTA aunque tenga rol secundario', () => {
  const admin = renderDashboard('/admin', 'ADMIN', ['ADMIN', 'TERAPEUTA']);
  expect(screen.getByText('Panel de administración')).toBeInTheDocument();
  admin.unmount();

  const terapeuta = renderDashboard('/terapeuta', 'ADMIN', ['ADMIN', 'TERAPEUTA']);
  expect(screen.getByText('Acceso restringido')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Ir a mi panel principal' })).toHaveAttribute('href', '/admin');
  terapeuta.unmount();

  renderDashboard('/terapeuta/mensajes', 'ADMIN', ['ADMIN', 'TERAPEUTA']);
  expect(screen.getByText('Acceso restringido')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Ir a mi panel principal' })).toHaveAttribute('href', '/admin');
});

it('permite el acceso de TERAPEUTA normal a su panel', () => {
  renderDashboard('/terapeuta', 'TERAPEUTA', ['TERAPEUTA']);
  expect(screen.getByText('Panel de terapeuta')).toBeInTheDocument();
});

it('deniega el dashboard de administración a una cuenta sin el rol requerido', () => {
  renderDashboard('/admin', 'PADRE', ['PADRE']);
  expect(screen.getByText('Acceso restringido')).toBeInTheDocument();
});

it('mantiene aislado al rol de soporte aunque tenga TERAPEUTA como rol secundario', () => {
  renderDashboard('/terapeuta', 'SOPORTE_TECNICO', ['SOPORTE_TECNICO', 'TERAPEUTA']);
  expect(screen.getByText('Acceso restringido')).toBeInTheDocument();
});
