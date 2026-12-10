import { useRef, useEffect, useLayoutEffect, useState, useCallback, useId } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  Check,
  Users,
  LogOut,
  Sparkles,
  Compass,
  User,
  Calendar,
  MessageSquare,
  Heart,
  FileText,
  Settings,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '@/modules/auth/application/useAuth';
import { useSelectedFamilyPatient } from '@/modules/padre/application/useSelectedFamilyPatient';
import { getPacienteAvatarImage } from '@/core/config/avatars';
import { Isotipo } from '@/shared/presentation/components/illustrations/Isotipo';
import { NotificationCenter } from '@/shared/presentation/components/common/NotificationCenter';
import type { View } from '@/shared/domain/types/navigation';
import './family-top-nav.css';

export interface FamilyTopNavProps {
  cur?: View;
  go: (view: View) => void;
  logout: () => void;
  padreUserName?: string;
  activeSection?: 'world' | 'journey' | 'family' | null;
  onSelectSection?: (section: 'world' | 'journey' | 'family' | null) => void;
}

export function FamilyTopNav({
  cur: _cur,
  go,
  logout,
  padreUserName,
  activeSection,
  onSelectSection,
}: FamilyTopNavProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { children, patient, selectPatient } = useSelectedFamilyPatient();
  const pickerRef = useRef<HTMLDetailsElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const moreTriggerRef = useRef<HTMLButtonElement>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreMenuId = useId();

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        pickerRef.current.open = false;
        setPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const displayName = padreUserName || (user ? `${user.nombres} ${user.apellidos || ''}`.trim() : 'Familia');

  const navLinks = [
    { label: 'Mi Mundo', path: '/padre?section=world', section: 'world' as const, icon: Sparkles },
    { label: 'Mi Camino ASHA', path: '/padre?section=journey', section: 'journey' as const, icon: Compass },
    { label: 'Para mi familia', path: '/padre?section=family', section: 'family' as const, icon: Users },
  ];

  const moreLinks = [
    { label: 'Para mi familia', path: '/padre?section=family', icon: Users },
    { label: 'Agenda y citas', path: '/padre/agenda', icon: Calendar },
    { label: 'Mensajes', path: '/padre/mensajes', icon: MessageSquare },
    { label: 'Terapeutas', path: '/padre/psicologos', icon: Heart },
    { label: 'Reportes', path: '/padre/reportes', icon: FileText },
    { label: 'Configuración', path: '/padre/config', icon: Settings },
    { label: 'Mis incidencias', path: '/padre/incidencias', icon: AlertTriangle },
  ];

  const currentSection = activeSection || searchParams.get('section');
  const isWorldRoute =
    location.pathname === '/padre/recompensas' ||
    location.pathname === '/mundo-asha' ||
    location.pathname.startsWith('/mundo-asha/');
  const isJourneyRoute =
    location.pathname === '/padre/recorrido' ||
    location.pathname === '/padre/seguimiento';
  const isFamilySubmodule =
    location.pathname.startsWith('/padre/') &&
    location.pathname !== '/padre/welcome' &&
    !isWorldRoute &&
    !isJourneyRoute;

  const handleNavClick = (item: typeof navLinks[number]) => {
    if (location.pathname === '/padre' && onSelectSection) {
      onSelectSection(item.section);
    } else {
      navigate(item.path);
    }
  };

  const isItemActive = (item: typeof navLinks[number]) => {
    if (item.section === 'world') {
      return (location.pathname === '/padre' && currentSection === 'world') || isWorldRoute;
    }
    if (item.section === 'journey') {
      return (location.pathname === '/padre' && currentSection === 'journey') || isJourneyRoute;
    }
    if (item.section === 'family') {
      return (location.pathname === '/padre' && (currentSection === 'family' || !currentSection)) || isFamilySubmodule;
    }
    return false;
  };

  const isMoreItemActive = (item: typeof moreLinks[number]) => {
    if (item.path.includes('section=family')) {
      const section = new URLSearchParams(location.search).get('section');
      return location.pathname === '/padre' && (section === 'family' || !section);
    }
    const path = item.path.split('?')[0];
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  const activeMoreLink = moreLinks.find(isMoreItemActive);

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!moreOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false);
        moreTriggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreOpen]);

  const handleMoreNavigation = (path: string) => {
    navigate(path);
    setMoreOpen(false);
    moreTriggerRef.current?.focus();
  };

  const activeIndex = navLinks.findIndex((item) => isItemActive(item));
  const navScrollRef = useRef<HTMLDivElement>(null);
  const navBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measureIndicator = useCallback(() => {
    if (activeIndex < 0) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    const activeBtn = navBtnRefs.current[activeIndex];
    if (!activeBtn) return;
    setIndicator({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: activeBtn.offsetWidth > 0,
    });
  }, [activeIndex]);

  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator]);

  useEffect(() => {
    const container = navScrollRef.current;
    window.addEventListener('resize', measureIndicator);
    let observer: ResizeObserver | null = null;
    if (container && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measureIndicator);
      observer.observe(container);
      navBtnRefs.current.forEach((btn) => {
        if (btn) observer?.observe(btn);
      });
    }
    return () => {
      window.removeEventListener('resize', measureIndicator);
      observer?.disconnect();
    };
  }, [measureIndicator]);

  return (
    <header className="ftn-header flex items-center justify-between px-6 py-3 bg-surface/90 backdrop-blur-md border-b border-line shrink-0 sticky top-0 z-20" role="banner">
      {/* Left side: Brand + Child picker */}
      <div className="ftn-top-row flex items-center gap-4">
        <button
          type="button"
          aria-label="Volver al inicio"
          onClick={() => {
            navigate('/padre/welcome');
          }}
          className="ftn-brand-btn flex items-center gap-2.5 text-left rounded-xl focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 cursor-pointer"
        >
          <Isotipo size={34} />
          <span className="font-display font-bold text-ink text-xl tracking-tight hidden sm:inline">AshaKids</span>
          <span className="ftn-brand-sub text-xs font-bold text-ink-3 border-l border-line pl-2.5">Centro Familiar</span>
        </button>

        {patient && (
          <details
            className="ftn-child-picker relative"
            ref={pickerRef}
            open={pickerOpen}
            onToggle={(e) => {
              if (e.currentTarget.open !== pickerOpen) {
                setPickerOpen(e.currentTarget.open);
              }
            }}
          >
            <summary
              aria-label={`Elegir perfil: ${patient.nombres_paciente}${patient.apellidos_paciente ? ` ${patient.apellidos_paciente}` : ''}`}
              onClick={(e) => {
                e.preventDefault();
                setPickerOpen(!pickerOpen);
              }}
              className="ftn-child-summary flex items-center gap-2 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-full px-3 py-1.5 transition-colors list-none cursor-pointer"
            >
              <img
                src={getPacienteAvatarImage(patient.avatar_nombre)}
                alt=""
                className="w-7 h-7 rounded-full object-cover bg-orange-100 p-0.5"
              />
              <span className="ftn-child-name font-extrabold text-sm text-ink">{patient.nombres_paciente}</span>
              <ChevronDown size={15} className={`text-ink-3 transition-transform ${pickerOpen ? 'rotate-180' : ''}`} />
            </summary>

            {pickerOpen && (
              <div className="asha-card absolute left-0 top-full mt-1.5 py-1.5 z-50 min-w-[200px]">
                <p className="px-3.5 py-1 text-[10px] font-bold text-ink-3 tracking-wider">Perfiles de la familia</p>
                {children.map((child) => (
                  <button
                    key={child.id_paciente}
                    type="button"
                    aria-pressed={child.id_paciente === patient.id_paciente}
                    onClick={() => {
                      selectPatient(child.id_paciente);
                      if (searchParams.has('world')) {
                        const nextParams = new URLSearchParams(searchParams);
                        nextParams.delete('world');
                        setSearchParams(nextParams, { replace: true });
                      }
                      setPickerOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2 text-left hover:bg-violet-50 transition-colors cursor-pointer ${
                      child.id_paciente === patient.id_paciente ? 'bg-violet-50 font-bold' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <img src={getPacienteAvatarImage(child.avatar_nombre)} alt="" className="w-6 h-6 rounded-full" />
                      <span className="text-xs text-ink">{child.nombres_paciente} {child.apellidos_paciente}</span>
                    </div>
                    {child.id_paciente === patient.id_paciente && <Check size={14} className="text-violet-600" />}
                  </button>
                ))}
              </div>
            )}
          </details>
        )}
      </div>

      {/* Center Nav Pills */}
      <nav className="ftn-nav-bar flex items-center gap-1.5 sm:gap-2" aria-label="Navegación del Centro Familiar">
        <div className="ftn-nav-scroll" ref={navScrollRef}>
          <span
            aria-hidden="true"
            className={`ftn-nav-indicator ${indicator.ready ? 'ftn-nav-indicator--visible' : ''}`}
            style={{
              width: `${indicator.width}px`,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
            }}
          />
          {navLinks.map((item, idx) => {
            const Icon = item.icon;
            const active = activeIndex === idx;
            return (
              <button
                key={item.label}
                ref={(el) => {
                  navBtnRefs.current[idx] = el;
                }}
                type="button"
                aria-label={`Ir a ${item.label}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNavClick(item)}
                className={`ftn-nav-btn flex items-center gap-2 px-3 sm:px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold transition-colors duration-200 ${active ? 'ftn-nav-btn--active text-violet-600' : 'text-ink-2 hover:text-violet-600'}`}
              >
                <Icon size={17} className={active ? 'text-violet-600' : 'text-ink-3'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className="ftn-more-row" ref={moreMenuRef}>
        <button
          ref={moreTriggerRef}
          type="button"
          className="ftn-more-trigger"
          aria-label={`Más opciones de navegación familiar${activeMoreLink ? `, sección actual: ${activeMoreLink.label}` : ''}`}
          aria-expanded={moreOpen}
          aria-controls={moreMenuId}
          onClick={() => setMoreOpen((open) => !open)}
        >
          <span>Más opciones</span>
          {activeMoreLink && <span className="ftn-more-current" aria-hidden="true">· {activeMoreLink.label}</span>}
          <ChevronDown size={16} aria-hidden="true" className={moreOpen ? 'ftn-more-chevron ftn-more-chevron--open' : 'ftn-more-chevron'} />
        </button>

        {moreOpen && (
          <nav id={moreMenuId} className="ftn-more-menu" aria-label="Navegación móvil familiar">
            {moreLinks.map((item) => {
              const Icon = item.icon;
              const active = isMoreItemActive(item);
              return (
                <button
                  key={item.label}
                  type="button"
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleMoreNavigation(item.path)}
                  className={`ftn-more-item${active ? ' ftn-more-item--active' : ''}`}
                >
                  <Icon size={19} aria-hidden="true" />
                  <span>{item.label}</span>
                  {active && <Check size={16} aria-hidden="true" className="ftn-more-check" />}
                </button>
              );
            })}
          </nav>
        )}
      </div>

      {/* Right side: User Profile Badge + Notification Bell + Salir Button */}
      <div className="ftn-user-section flex items-center gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-violet-100/80 border border-violet-200 flex items-center justify-center text-violet-600 font-black text-sm shrink-0">
            <User size={18} />
          </div>
          <div className="ftn-parent-info text-left hidden lg:block">
            <p className="ftn-parent-name text-xs sm:text-sm font-extrabold text-ink leading-tight truncate max-w-[150px]">
              {displayName}
            </p>
            <p className="ftn-parent-label text-[11px] font-semibold text-ink-3">Tutor / Familia</p>
          </div>
        </div>
        <NotificationCenter go={go} compact />

        <button
          type="button"
          onClick={logout}
          aria-label="Cerrar sesión"
          className="ftn-logout-btn flex items-center gap-1.5 min-h-11 px-3 py-1.5 rounded-2xl border border-danger/30 text-danger-ink hover:bg-danger-soft text-xs font-extrabold transition-colors"
        >
          <LogOut size={15} />
          <span className="ftn-logout-text">Salir</span>
        </button>
      </div>
    </header>
  );
}
