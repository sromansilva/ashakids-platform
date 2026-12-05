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
          </Routes>
        </RouteAccess>
      </AuthContext.Provider>
    </MemoryRouter>,
  );

it('permite que una cuenta ADMIN+TERAPEUTA entre a ambos paneles', () => {
  const admin = renderDashboard('/admin', 'ADMIN', ['ADMIN', 'TERAPEUTA']);
  expect(screen.getByText('Panel de administración')).toBeInTheDocument();
  admin.unmount();

  renderDashboard('/terapeuta', 'ADMIN', ['ADMIN', 'TERAPEUTA']);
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
