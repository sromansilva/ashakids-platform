import { CheckCircle2, Clock, FileText, History, Inbox, Info, Send } from "lucide-react";
import type { Incidencia } from "@/modules/comunicacion/infrastructure/incidenciasService";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { IncidentsTable } from "@/shared/presentation/components/common/IncidentsTable";
import { StateView } from "@/shared/presentation/components/common/StateView";

export type AdminOperacionTab = "RECIBIDAS" | "ENVIAR" | "HISTORIAL";

export function AdminOperacionTabs({
  adminTab, setAdminTab, total, items, enviadas,
}: {
  adminTab: AdminOperacionTab;
  setAdminTab: (tab: AdminOperacionTab) => void;
  total: number | null;
  items: unknown[];
  enviadas: Incidencia[];
}) {
  return (
      <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border-2 border-line w-fit max-w-full">
        <button
          type="button"
          aria-pressed={adminTab === 'RECIBIDAS'}
          onClick={() => setAdminTab('RECIBIDAS')}
          className={`flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            adminTab === 'RECIBIDAS'
              ? 'bg-violet-600 text-white asha-press asha-press-violet'
              : 'text-ink-2 hover:bg-violet-50'
          }`}
        >
          <Inbox size={15} /> Incidencias recibidas ({total !== null ? total : items.length})
        </button>
        <button
          type="button"
          aria-pressed={adminTab === 'ENVIAR'}
          onClick={() => setAdminTab('ENVIAR')}
          className={`flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            adminTab === 'ENVIAR'
              ? 'bg-violet-600 text-white asha-press asha-press-violet'
              : 'text-ink-2 hover:bg-violet-50'
          }`}
        >
          <Send size={15} /> Reportar a Soporte Técnico
        </button>
        <button
          type="button"
          aria-pressed={adminTab === 'HISTORIAL'}
          onClick={() => setAdminTab('HISTORIAL')}
          className={`flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            adminTab === 'HISTORIAL'
              ? 'bg-violet-600 text-white asha-press asha-press-violet'
              : 'text-ink-2 hover:bg-violet-50'
          }`}
        >
          <History size={15} /> Reportes que envié a Soporte {enviadas.length > 0 ? `(${enviadas.length})` : ''}
        </button>
      </div>
  );
}
export function AdminOperacionMetrics({
  kpiReady, countRecibidas, countEnRevision, countResueltas,
}: {
  kpiReady: boolean;
  countRecibidas: number;
  countEnRevision: number;
  countResueltas: number;
}) {
  return (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Crd tone="violet" className="p-3.5 sm:p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-white/80 text-violet-600 flex items-center justify-center shrink-0">
                  <FileText size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink-2 truncate">Nuevas para Administración</p>
                  <p className="font-display text-2xl font-semibold text-violet-800 tabular-nums">{kpiReady ? countRecibidas : '—'}</p>
                </div>
              </Crd>

              <Crd tone="orange" className="p-3.5 sm:p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-white/80 text-orange-500 flex items-center justify-center shrink-0">
                  <Clock size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink-2 truncate">En atención (todas las áreas)</p>
                  <p className="font-display text-2xl font-semibold text-orange-800 tabular-nums">{kpiReady ? countEnRevision : '—'}</p>
                </div>
              </Crd>

              <Crd tone="teal" className="p-3.5 sm:p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-white/80 text-teal-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink-2 truncate">Resueltas (todas las áreas)</p>
                  <p className="font-display text-2xl font-semibold text-teal-800 tabular-nums">{kpiReady ? countResueltas : '—'}</p>
                </div>
              </Crd>
            </div>
            <p className="text-xs font-medium text-ink-3">Estas cifras cuentan las incidencias ya cargadas y no cambian con los filtros de abajo. «Nuevas para Administración» solo incluye las dirigidas a esta área; «En atención» y «Resueltas» incluyen todas las áreas.</p>
          </div>
  );
}
export function AdminOperacionHint() {
  return (
          <div className="px-4 py-3 rounded-2xl bg-violet-50 border border-violet-200 flex items-center gap-3 text-sm text-violet-700 font-bold">
            <Info size={18} className="shrink-0" />
            <span>Selecciona una incidencia para revisar el detalle y actualizar su estado.</span>
          </div>
  );
}
export function AdminOperacionHistory({
  adminTab, enviadas, errorEnviadas, loadingEnviadas, loadEnviadas,
}: {
  adminTab: AdminOperacionTab;
  enviadas: Incidencia[];
  errorEnviadas: boolean;
  loadingEnviadas: boolean;
  loadEnviadas: () => void;
}) {
  return (
    <>
      {adminTab === 'HISTORIAL' && (
        <div className="space-y-4">
          <Crd className="p-5">
            <h2 className="font-display text-base font-semibold text-ink">Reportes enviados a Soporte Técnico</h2>
            <p className="text-xs text-ink-2 font-medium mt-0.5">
              Historial de los problemas técnicos que Administración reportó al equipo de soporte.
            </p>
          </Crd>

          {errorEnviadas ? (
            <StateView variant="error" message="No se pudo cargar el historial. Intenta nuevamente." onRetry={loadEnviadas} />
          ) : (
            <IncidentsTable
              items={enviadas}
              loading={loadingEnviadas}
              onRefresh={loadEnviadas}
              canUpdateStatus={false}
              isReceivedView={false}
              emptyMessage="Aún no has enviado reportes a Soporte Técnico."
            />
          )}
        </div>
      )}
    </>
  );
}