import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/modules/auth/application/useAuth';
import { PortalHeader } from '@/core/layouts/PortalHeader';

export function SoporteLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isConfig = pathname.startsWith('/soporte/config');
  const isIncidents = !isConfig;

  return (
    <div data-portal="pro" className="flex h-[100dvh] flex-col overflow-hidden bg-canvas-pro text-ink">
      <PortalHeader role="soporte" title={isConfig ? 'Perfil y seguridad' : 'Incidencias técnicas'} userName={user?.nombres ? `${user.nombres} ${user.apellidos || ''}` : undefined} logout={async () => { await logout(); navigate('/login'); }} />
      <div className="shrink-0 border-b border-line bg-surface px-4 sm:px-8">
        <nav aria-label="Soporte Técnico" className="mx-auto flex max-w-[1600px] flex-wrap gap-2 py-2">
          <Link
            to="/soporte/incidencias"
            aria-current={isIncidents ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center rounded-2xl px-3.5 py-2 text-sm font-bold transition-colors ${
              isIncidents
                ? 'bg-violet-100 text-violet-800 shadow-[0_3px_0_var(--color-line-strong)]'
                : 'text-ink-2 hover:bg-violet-50 hover:text-violet-700'
            }`}
          >
            Incidencias técnicas
          </Link>
          <Link
            to="/soporte/config"
            aria-current={isConfig ? 'page' : undefined}
            className={`inline-flex min-h-11 items-center rounded-2xl px-3.5 py-2 text-sm font-bold transition-colors ${
              isConfig
                ? 'bg-violet-100 text-violet-800 shadow-[0_3px_0_var(--color-line-strong)]'
                : 'text-ink-2 hover:bg-violet-50 hover:text-violet-700'
            }`}
          >
            Perfil y seguridad
          </Link>
        </nav>
      </div>
      <main className="min-h-0 w-full flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
