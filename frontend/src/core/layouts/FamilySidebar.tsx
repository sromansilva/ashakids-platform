import { useState, useRef, useEffect, useId } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Users, Calendar, MessageSquare, Heart, FileText, Settings, AlertTriangle, ChevronDown, Check } from 'lucide-react';
import { Isotipo } from '@/shared/presentation/components/illustrations/Isotipo';
import { useSelectedFamilyPatient } from '@/modules/padre/application/useSelectedFamilyPatient';
import { getPacienteAvatarImage } from '@/core/config/avatars';
import type { View } from '@/shared/domain/types/navigation';

export function FamilySidebar({ go }: { go: (view: View) => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { children, patient, selectPatient } = useSelectedFamilyPatient();
  const [open, setOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  const navItems = [
    { label: 'Para mi familia', icon: Users, view: 'padre' as View, path: '/padre?section=family' },
    { label: 'Agenda y citas', icon: Calendar, view: 'padre/agenda' as View, path: '/padre/agenda' },
    { label: 'Mensajes', icon: MessageSquare, view: 'padre/mensajes' as View, path: '/padre/mensajes' },
    { label: 'Terapeutas', icon: Heart, view: 'padre/psicologos' as View, path: '/padre/psicologos' },
    { label: 'Reportes', icon: FileText, view: 'padre/reportes' as View, path: '/padre/reportes' },
    { label: 'Configuración', icon: Settings, view: 'padre/config' as View, path: '/padre/config' },
    { label: 'Mis incidencias', icon: AlertTriangle, view: 'padre/incidencias' as View, path: '/padre/incidencias' },
  ];

  const isActive = (item: typeof navItems[number]) => {
    if (item.path.includes('section=family')) {
      return location.pathname === '/padre' && (new URLSearchParams(location.search).get('section') === 'family' || !new URLSearchParams(location.search).get('section'));
    }
    return location.pathname.startsWith(item.path);
  };

  return (
    <aside data-portal="familia" className="family-role-sidebar hidden md:flex h-full min-h-0 sticky top-0 border-r border-line flex-col bg-white flex-shrink-0 z-30" aria-label="Navegación familiar">
      {/* Brand Header */}
      <div className="family-sidebar-brand flex items-center gap-2.5 px-6 py-5 shrink-0">
        <Isotipo size={34} />
        <span className="font-display font-semibold text-ink text-xl tracking-tight">AshaKids</span>
        <span className="text-xs font-bold text-ink-3 border-l border-line pl-2.5">Centro Familiar</span>
      </div>

      {/* Child Selector Pill */}
      {patient && (
        <div className="family-sidebar-picker px-5 mb-4 relative shrink-0" ref={pickerRef}>
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls={listId}
            aria-label={`Perfil de ${patient.nombres_paciente}. Cambiar hijo`}
            className="w-full flex items-center justify-between gap-2.5 bg-violet-50 hover:bg-violet-100 border-2 border-violet-200 rounded-2xl px-3.5 py-2 transition-colors shadow-[0_3px_0_var(--color-violet-200)]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={getPacienteAvatarImage(patient.avatar_nombre)}
                alt=""
                className="w-7 h-7 rounded-full object-cover bg-violet-100 p-0.5 shrink-0"
              />
              <span className="font-extrabold text-sm text-ink truncate">{patient.nombres_paciente}</span>
            </div>
            <ChevronDown size={15} className={`text-ink-3 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div
              id={listId}
              className="absolute left-5 right-5 top-full mt-1.5 bg-white rounded-2xl border-2 border-line py-1.5 z-50 shadow-[0_4px_0_var(--color-line)]"
            >
              <p className="px-3.5 py-1 text-[10px] font-bold text-ink-3 tracking-wider">Perfiles de la familia</p>
              {children.map((child) => (
                <button
                  key={child.id_paciente}
                  type="button"
                  onClick={() => {
                    selectPatient(child.id_paciente);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2 text-left hover:bg-violet-50 transition-colors ${
                    child.id_paciente === patient.id_paciente ? 'bg-violet-50 font-bold' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <img src={getPacienteAvatarImage(child.avatar_nombre)} alt="" className="w-6 h-6 rounded-full shrink-0" />
                    <span className="text-xs text-ink truncate">{child.nombres_paciente} {child.apellidos_paciente}</span>
                  </div>
                  {child.id_paciente === patient.id_paciente && <Check size={14} className="text-violet-600 shrink-0" />}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Nav List */}
      <nav aria-label="Herramientas para mi familia" className="flex-1 overflow-y-auto py-2 flex flex-col gap-1 px-3">
        {navItems.map((item) => {
          const active = isActive(item);
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              aria-label={item.label}
              title={item.label}
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                if (item.path.startsWith('/padre?')) {
                  navigate(item.path);
                } else {
                  go(item.view);
                }
              }}
              className={`family-sub-nav-btn relative flex items-center justify-center rounded-2xl text-sm font-bold w-full text-left ${
                active
                  ? 'family-sub-nav-btn--active bg-violet-100 text-violet-800 shadow-[0_3px_0_var(--color-line-strong)]'
                  : 'text-ink-2 hover:bg-violet-50 hover:text-violet-700'
              }`}
            >
              <Icon size={22} strokeWidth={active ? 2.25 : 1.9} className={`family-nav-icon shrink-0 ${active ? 'text-violet-800' : 'text-ink-3'}`} />
              <span className="family-sidebar-label">{item.label}</span>
            </button>
          );
        })}
      </nav>

    </aside>
  );
}

