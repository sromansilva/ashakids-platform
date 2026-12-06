import { useEffect } from 'react';
import { Eye, Video, Search, Calendar, FileText, X } from 'lucide-react';
import { useTerapeutaPacientes } from './useTerapeutaPacientes';
import { PatientClinicalHistory } from './PatientClinicalHistory';
import { PatientTreatmentStatus } from './PatientTreatmentStatus';
import { StateView, remoteErrorMessage } from '@/shared/presentation/components/common/StateView';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { SplitView } from '@/shared/presentation/components/common/SplitView';

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function TerapeutaPacientes(props: Parameters<typeof useTerapeutaPacientes>[0]) {
  const {
    query,
    sessions,
    appointments,
    selected,
    setSelected,
    expTab,
    setExpTab,
    search,
    setSearch,
    patientsList,
  } = useTerapeutaPacientes(props);

  const normalizedSearch = normalizeSearchText(search);
  const filtered = patientsList.filter((row) => normalizeSearchText(row.name).includes(normalizedSearch));
  const p = filtered.find((row) => row.id === selected);

  useEffect(() => {
    if (selected !== null && !filtered.some((row) => row.id === selected)) {
      setSelected(null);
    }
  }, [filtered, selected, setSelected]);

  const remoteError = query.error || sessions.error || appointments.error;
  const feedback = query.isPending ? (
    <StateView variant="loading" text="Cargando datos…" />
  ) : remoteError ? (
    <StateView
      variant="error"
      message={remoteErrorMessage(remoteError, remoteError instanceof Error ? remoteError.message : 'No se pudo completar la operación.')}
      onRetry={() => {
        void query.refetch();
        void sessions.refetch();
        void appointments.refetch();
      }}
    />
  ) : null;

  const listNode = (
    <div className="space-y-2.5">
      {query.isSuccess && !query.error && !filtered.length && (
        search.trim()
          ? <StateView variant="no-results" onClearFilters={() => setSearch('')} />
          : <StateView variant="empty" title="Sin pacientes autorizados" description="No tienes pacientes asignados por el momento." />
      )}

      {filtered.map((row) => {
        const isSelected = p?.id === row.id;
        return (
          <Crd
            key={row.id}
            className={`flex min-h-[60px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 transition-colors lg:flex-nowrap ${
              isSelected ? 'border-violet-600 ring-1 ring-violet-600' : 'hover:border-violet-300'
            }`}
          >
            {/* Identity */}
            <div className="flex min-w-[200px] items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-600 text-sm font-extrabold text-white">
                {row.av}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-display text-base font-bold text-ink">{row.name}</h2>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-[11px] font-extrabold text-ok-ink">
                    <span className="h-1.5 w-1.5 rounded-full bg-ok" />
                    Activo
                  </span>
                </div>
                <p className="text-xs text-ink-3">{row.age} años</p>
              </div>
            </div>

            {/* Metrics */}
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-1 text-xs text-ink-2">
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={14} className="shrink-0 text-violet-600" aria-hidden="true" />
                <span className="font-semibold text-ink-3">Próxima:</span>
                <span className="font-extrabold text-ink">{row.nextSession || 'Por agendar'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileText size={14} className="shrink-0 text-ok-ink" aria-hidden="true" />
                <span className="font-extrabold text-ink">{row.sessions}</span>
                <span className="font-semibold text-ink-3">{row.sessions === 1 ? 'sesión' : 'sesiones'}</span>
              </span>
            </div>

            {/* CTA Button */}
            <Btn
              size="sm"
              variant={isSelected ? 'primary' : 'outline'}
              onClick={() => {
                setSelected(row.id);
                setExpTab('resumen');
              }}
              className="w-full shrink-0 sm:w-auto"
            >
              <Eye size={15} />
              Abrir expediente
            </Btn>
          </Crd>
        );
      })}
    </div>
  );

  const detailNode = p ? (
    <Crd className="space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet-600 text-base font-extrabold text-white">
            {p.av}
          </div>
          <div className="min-w-0">
            <h2 className="break-words font-display text-xl font-bold text-ink">{p.name}</h2>
            <p className="text-xs text-ink-2">
              {p.age} años · <span className="font-bold text-ok-ink">● {p.status}</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Btn size="sm" onClick={() => setExpTab('sesiones')}>
            <Video size={14} />
            Ver sesiones
          </Btn>
          <button
            type="button"
            aria-label="Volver a pacientes"
            onClick={() => setSelected(null)}
            className="min-h-11 min-w-11 inline-flex cursor-pointer items-center justify-center rounded-2xl text-ink-3 transition-colors hover:bg-violet-50 hover:text-violet-600"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface-2 p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-600">
            <Calendar size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-ink-2">Próxima cita</p>
            <p className="truncate text-sm font-extrabold text-ink">{p.nextSession || 'Por agendar'}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface-2 p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok-ink">
            <FileText size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-ink-2">Sesiones atendidas</p>
            <p className="text-sm font-extrabold text-ink">{p.sessions}</p>
          </div>
        </div>
        <div className="sm:col-span-2 rounded-2xl border border-line bg-surface-2 p-3">
          <PatientTreatmentStatus patientId={p.id} />
        </div>
      </div>

      <nav aria-label="Expediente" className="flex flex-wrap gap-2">
        {(['resumen', 'sesiones', 'reportes'] as const).map((tab) => (
          <button
            key={tab}
            aria-pressed={expTab === tab}
            onClick={() => setExpTab(tab)}
            className={`min-h-11 cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition-all ${
              expTab === tab
                ? 'bg-violet-600 text-white asha-press asha-press-violet'
                : 'border-2 border-line bg-surface text-ink-2 hover:bg-violet-50'
            }`}
          >
            {tab === 'resumen' ? 'Resumen' : tab === 'sesiones' ? 'Sesiones' : 'Reportes'}
          </button>
        ))}
      </nav>

      {expTab === 'resumen' && (
        <div className="space-y-3 rounded-2xl border border-line bg-surface-2 p-4">
          <div>
            <h3 className="font-display text-base font-bold text-ink">Resumen del expediente</h3>
            <p className="text-xs text-ink-2">Vista general de la atención y seguimiento de {p.name}.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn size="sm" variant="outline" onClick={() => setExpTab('sesiones')}>
              Ver todas las sesiones
            </Btn>
            <Btn size="sm" variant="primary" onClick={() => setExpTab('reportes')}>
              Ver reportes y planes
            </Btn>
          </div>
        </div>
      )}
      {expTab === 'sesiones' && <PatientClinicalHistory key={`sessions-${p.id}`} patientId={p.id} />}
      {expTab === 'reportes' && <PatientClinicalHistory key={`reports-${p.id}`} patientId={p.id} reportsOnly />}
    </Crd>
  ) : undefined;

  return (
    <div className="therapist-page text-ink">
      <PageShell>
        <PageHeader
          title="Pacientes"
          description="Expedientes clínicos y seguimiento de tus pacientes activos."
          meta={
            <Bdg color="violet">
              {patientsList.length} paciente{patientsList.length === 1 ? '' : 's'} activo{patientsList.length === 1 ? '' : 's'}
            </Bdg>
          }
          actions={
            <div className="relative w-full sm:w-72">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
              <input
                type="text"
                aria-label="Buscar paciente por nombre"
                placeholder="Buscar paciente…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-h-11 w-full rounded-2xl border-2 border-line bg-surface py-2 pl-10 pr-4 text-sm text-ink placeholder:text-ink-4 focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-100"
              />
            </div>
          }
        />

        {feedback}

        <SplitView
          list={listNode}
          detail={detailNode}
          detailLabel={p ? `Expediente de ${p.name}` : 'Detalle'}
        />
      </PageShell>
    </div>
  );
}
