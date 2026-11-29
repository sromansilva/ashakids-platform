import type { usePadreReportes } from './usePadreReportes';
import { ChevronRight, Video, Building2, Calendar, FileText } from 'lucide-react';
import { SessionActions } from '@/shared/presentation/components/common/SessionActions';

type Props = Pick<ReturnType<typeof usePadreReportes>, 'sessions' | 'openSession' | 'setOpenSession'> & { ready: boolean };

export function PadreReportesundefined({ sessions, openSession, setOpenSession, ready }: Props) {
  return (
    <div className="w-full max-w-[1500px] mx-auto p-4 sm:p-8 text-ak-text" style={{ fontFamily: '"Nunito", system-ui, sans-serif' }}>
      {/* Page Title & Subtitle */}
      <div className="mb-6">
        <h1 className="text-3xl font-black text-ak-text tracking-tight">Reportes de sesiones</h1>
        <p className="text-sm font-medium text-ak-text-muted mt-1.5 max-w-3xl leading-relaxed">
          Historial y reportes guardados por el profesional asignado. Abre una sesión para consultar o descargar su PDF.
        </p>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-7">
        {/* KPI 1 */}
        <div className="bg-white rounded-3xl p-5 border border-ak-border shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-ak-accent-soft text-ak-accent flex items-center justify-center shrink-0">
            <Calendar size={22} />
          </div>
          <div>
            <p className="text-xs font-bold text-ak-text-subtle">Sesiones totales</p>
            <p className="text-2xl font-black text-ak-accent mt-0.5">
              {ready ? String(sessions.length) : 'Sin datos'}
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="space-y-4">
          {ready && sessions.length === 0 && (
            <div className="bg-white rounded-3xl border border-ak-border p-8 text-center text-sm font-bold text-ak-text-subtle">
              No hay sesiones registradas actualmente para este hijo.
            </div>
          )}

          {sessions.map((s) => {
            const isExpanded = openSession === s.id;
            const isVirtual = s.type === 'virtual';

            return (
              <div
                key={s.id}
                className="bg-white rounded-2xl border border-ak-border overflow-hidden transition-all hover:border-ak-accent/40 shadow-xs"
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={`session-detail-${s.id}`}
                  onClick={() => setOpenSession(isExpanded ? null : s.id)}
                  className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-slate-50 transition-colors gap-4"
                >
                  {/* Left: Icon + Info */}
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                        isVirtual ? 'bg-ak-accent-soft text-ak-accent' : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {isVirtual ? <Video size={20} /> : <Building2 size={20} />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-extrabold text-base text-ak-text truncate">
                        {s.date} · {s.time}
                      </p>
                      <p className="text-xs font-semibold text-ak-text-subtle mt-0.5 truncate">
                        {s.patient} · {s.therapist}
                      </p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap text-xs">
                        <span className="text-ak-text-muted font-bold capitalize">{s.type}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                            s.state === 'FINALIZADA'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-ak-accent-soft text-ak-accent'
                          }`}
                        >
                          {s.state}
                        </span>
                        <span className="text-ak-text-subtle">· {s.duration}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Report status badge & Arrow */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                          s.reportAvailable
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-ak-accent-soft text-ak-text-subtle'
                        }`}
                      >
                        <FileText size={18} />
                      </div>
                      <span
                        className={`text-xs font-black hidden sm:inline ${
                          s.reportAvailable ? 'text-ak-accent' : 'text-ak-text-subtle'
                        }`}
                      >
                        {s.reportAvailable ? 'Reporte guardado disponible' : 'Sin reporte guardado'}
                      </span>
                    </div>
                    <ChevronRight
                      size={18}
                      className={`text-ak-accent transition-transform ${
                        isExpanded ? 'rotate-90' : ''
                      }`}
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div
                    id={`session-detail-${s.id}`}
                    className="p-5 border-t border-ak-border bg-[#FBFBFE]"
                  >
                    <SessionActions appointmentId={s.appointmentId} />
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}
