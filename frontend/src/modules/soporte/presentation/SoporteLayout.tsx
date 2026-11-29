import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/modules/auth/application/useAuth';
import { Wrench, LogOut, ShieldAlert, User } from 'lucide-react';

export function SoporteLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const isIncidencias = pathname === '/soporte' || pathname.startsWith('/soporte/incidencias');
  const isConfig = pathname.startsWith('/soporte/config');

  return (
    <div data-role="soporte" className="flex h-[100dvh] flex-col overflow-hidden bg-slate-50/50 text-ak-text" style={{ fontFamily: '"Nunito", system-ui, sans-serif' }}>
      <header className="shrink-0 border-b border-ak-border bg-white px-4 py-4 sm:px-8 shadow-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <Link to="/soporte" className="flex items-center gap-2.5 text-lg font-black text-ak-accent">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ak-accent-soft text-ak-accent">
              <Wrench size={18} />
            </span>
            <span>AshaKids · Soporte Técnico</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <div className="flex items-center gap-2 rounded-xl bg-ak-accent-soft/30 px-3 py-1.5 text-xs font-bold text-ak-text">
              <User size={14} className="text-ak-accent" />
              <span>{user?.nombres} {user?.apellidos}</span>
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-xl border border-ak-border px-3.5 py-1.5 text-xs font-bold text-ak-text-muted hover:bg-slate-50 hover:text-ak-text transition-colors"
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
            >
              <LogOut size={13} />
              Cerrar sesión
            </button>
          </div>
        </div>
        <nav aria-label="Soporte Técnico" className="mx-auto mt-4 flex max-w-7xl flex-wrap gap-6 text-sm">
          <Link
            to="/soporte/incidencias"
            aria-current={isIncidencias ? 'page' : undefined}
            className={`font-extrabold pb-1 transition-colors flex items-center gap-1.5 ${
              isIncidencias
                ? 'text-ak-accent border-b-2 border-ak-accent'
                : 'text-ak-text-muted hover:text-ak-accent'
            }`}
          >
            <ShieldAlert size={15} />
            Incidencias técnicas
          </Link>
          <Link
            to="/soporte/config"
            aria-current={isConfig ? 'page' : undefined}
            className={`font-extrabold pb-1 transition-colors flex items-center gap-1.5 ${
              isConfig
                ? 'text-ak-accent border-b-2 border-ak-accent'
                : 'text-ak-text-muted hover:text-ak-accent'
            }`}
          >
            <User size={15} />
            Perfil y seguridad
          </Link>
        </nav>
      </header>
      <main className="mx-auto min-h-0 w-full max-w-7xl flex-1 overflow-y-auto p-4 sm:p-8">{children}</main>
    </div>
  );
}
