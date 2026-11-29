import { ChevronLeft, Eye, Search } from 'lucide-react';
import { useTerapeutaPacientes } from './useTerapeutaPacientes';
import { PatientClinicalHistory } from './PatientClinicalHistory';
import { PatientTreatmentStatus } from './PatientTreatmentStatus';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { EmptyState, ErrorState, SkeletonList } from '@/shared/presentation/components/common/StateViews';
import { Field } from '@/shared/presentation/components/common/Field';
import { TextInput } from '@/shared/presentation/components/common/FormControls';
import { StatusBadge } from '@/shared/presentation/components/common/StatusBadge';
import { TabPanel, Tabs, type TabItem } from '@/shared/presentation/components/common/Tabs';
import { patientActiveStatusTone } from '@/shared/presentation/components/common/statusTone';

type PatientTab = 'resumen' | 'sesiones' | 'reportes';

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

  const patient = patientsList.find((row) => row.id === selected);
  const matchingPatients = patientsList.filter((row) => row.name.toLocaleLowerCase('es').includes(search.trim().toLocaleLowerCase('es')));
  const filtered = appointments.isSuccess && !appointments.error
    ? [...matchingPatients].sort((left, right) => (left.nextSessionAt ?? Number.POSITIVE_INFINITY) - (right.nextSessionAt ?? Number.POSITIVE_INFINITY))
    : matchingPatients;
  const retrySessions = () => void sessions.refetch();
  const retryAppointments = () => void appointments.refetch();

  if (patient) {
    const patientSessions = (sessions.data ?? []).filter((session) => session.cita.id_paciente === patient.id);
    const tabItems: TabItem[] = [
      { value: 'resumen', label: 'Resumen' },
      {
        value: 'sesiones',
        label: 'Sesiones',
        ...(sessions.isSuccess && !sessions.error
          ? { count: patientSessions.length, countLabel: patientSessions.length + ' sesiones' }
          : {}),
      },
      {
        value: 'reportes',
        label: 'Reportes',
        ...(sessions.isSuccess && !sessions.error
          ? {
              count: patientSessions.filter((session) => session.reporte_disponible).length,
              countLabel: patientSessions.filter((session) => session.reporte_disponible).length + ' reportes',
            }
          : {}),
      },
    ];
    const activeStatus = patientActiveStatusTone(patient.active);

    return (
      <div className="therapist-page w-full min-w-0 space-y-5 px-4 py-4 text-ak-text sm:px-6 sm:py-5 xl:px-8">
        <header className="sticky top-0 z-(--ak-z-sticky) -mx-4 border-b border-ak-border-subtle bg-ak-surface-page px-4 pb-3 pt-2 sm:-mx-6 sm:px-6 xl:-mx-8 xl:px-8">
          <div className="mb-3">
            <Btn
              variant="ghost"
              leadingIcon={<ChevronLeft size={16} />}
              onClick={() => setSelected(null)}
            >
              Volver a Pacientes
            </Btn>
          </div>
          <div className="grid gap-3 rounded-ak-card border-l-[3px] border-ak-select-bar bg-ak-accent-soft p-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1fr)] sm:items-center sm:p-4">
            <div className="min-w-0">
              <h1 className="break-words text-ak-title text-ak-text">{patient.name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-ak-small text-ak-text-2">
                  <span className="tabular-nums">{patient.age}</span> años
                </span>
                <StatusBadge tone={activeStatus.tone} size="sm">{activeStatus.label}</StatusBadge>
              </div>
            </div>
            <PatientTreatmentStatus patientId={patient.id} />
            <div className="min-w-0">
              <p className="text-ak-small font-bold text-ak-text-2">Próxima sesión</p>
              <p className="mt-1 break-words text-ak-small font-bold text-ak-text tabular-nums">
                {patient.nextSession}
              </p>
            </div>
          </div>
        </header>

        {sessions.error && (
          <ErrorState
            title="No se pudieron cargar los contadores de sesiones"
            description="El expediente sigue disponible. Vuelve a intentarlo para actualizar los contadores."
            onRetry={retrySessions}
            retrying={sessions.isFetching}
          />
        )}
        {appointments.error && (
          <ErrorState
            title="No se pudo cargar la próxima sesión"
            description="Vuelve a intentarlo para actualizar la fecha de la cita."
            onRetry={retryAppointments}
            retrying={appointments.isFetching}
          />
        )}

        <Tabs
          ariaLabel={'Expediente de ' + patient.name}
          items={tabItems}
          value={expTab}
          onValueChange={(value) => setExpTab(value as PatientTab)}
          variant="underline"
        >
          <TabPanel value="resumen" className="min-w-0">
            <div className="space-y-5">
              <section className="space-y-3">
                <div>
                  <h2 className="text-ak-subtitle text-ak-text">Actividad reciente</h2>
                  <p className="mt-1 text-ak-body text-ak-text-2">Últimas sesiones y su estado de reporte.</p>
                </div>
                <PatientClinicalHistory patientId={patient.id} mode="recent" />
              </section>
            </div>
          </TabPanel>
          <TabPanel value="sesiones" className="min-w-0">
            <PatientClinicalHistory patientId={patient.id} mode="sessions" />
          </TabPanel>
          <TabPanel value="reportes" className="min-w-0">
            <PatientClinicalHistory patientId={patient.id} mode="reports" />
          </TabPanel>
        </Tabs>
      </div>
    );
  }

  return (
    <div data-density="compact" className="therapist-page w-full min-w-0 space-y-5 px-4 py-4 text-ak-text sm:px-6 sm:py-5 xl:px-8">
      <header className="flex flex-col gap-4 rounded-ak-panel border border-ak-border-subtle bg-ak-surface-card p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div>
          <h1 className="text-ak-display text-ak-text">Pacientes</h1>
          {query.isSuccess && (
            <p className="mt-1 text-ak-small text-ak-text-2">
              <span className="tabular-nums">{patientsList.length}</span>{' '}
              {patientsList.length === 1 ? 'paciente asignado' : 'pacientes asignados'}
            </p>
          )}
        </div>
        <div className="w-full sm:max-w-sm">
          <Field label="Buscar pacientes">
            {({ id }) => (
              <div className="relative">
                <Search aria-hidden="true" size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ak-text-2" />
                <TextInput
                  id={id}
                  type="search"
                  placeholder="Escribe un nombre"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="pl-10"
                />
              </div>
            )}
          </Field>
        </div>
      </header>

      {sessions.error && (
        <ErrorState
          title="No se pudieron cargar los contadores de sesiones"
          description="El listado sigue disponible. Vuelve a intentarlo para actualizar los datos de sesión."
          onRetry={retrySessions}
          retrying={sessions.isFetching}
        />
      )}
      {appointments.error && (
        <ErrorState
          title="No se pudieron cargar las próximas sesiones"
          description="El listado sigue disponible. Vuelve a intentarlo para actualizar las fechas."
          onRetry={retryAppointments}
          retrying={appointments.isFetching}
        />
      )}

      {query.isPending ? (
        <SkeletonList count={5} label="Cargando pacientes…" />
      ) : query.error ? (
        <ErrorState
          title="No se pudieron cargar los pacientes"
          description="Vuelve a intentarlo para consultar los expedientes asignados."
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : patientsList.length === 0 ? (
        <EmptyState
          title="Aún no tienes pacientes asignados"
          description="Los expedientes que te asignen aparecerán aquí."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No hay pacientes que coincidan con la búsqueda"
          description="Prueba con otro nombre."
          compact
        />
      ) : (
        <ol aria-label="Pacientes asignados" className="divide-y divide-ak-border-subtle border-y border-ak-border-subtle bg-ak-surface-card">
          {filtered.map((row) => {
            const activeStatus = patientActiveStatusTone(row.active);
            const isSelected = selected === row.id;
            return (
              <li
                key={row.id}
                className={isSelected ? 'border-l-[3px] border-ak-select-bar bg-ak-accent-soft' : ''}
              >
                <article className="grid min-w-0 gap-4 px-[var(--ak-cell-px)] py-[var(--ak-cell-py)] sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1.1fr)_auto] sm:items-center">
                  <div className="flex min-w-0 items-center gap-3">
                    <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ak-accent-soft text-ak-accent-text text-ak-small font-bold">
                      {row.av}
                    </span>
                    <div className="min-w-0">
                      <h2 className="break-words text-ak-subtitle text-ak-text">{row.name}</h2>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-ak-small text-ak-text-2">
                          <span className="tabular-nums">{row.age}</span> años
                        </span>
                        <StatusBadge tone={activeStatus.tone} size="sm">{activeStatus.label}</StatusBadge>
                      </div>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <p className="text-ak-small font-bold text-ak-text-2">Próxima sesión</p>
                    <p className="mt-1 break-words text-ak-small text-ak-text tabular-nums">{row.nextSession}</p>
                  </div>

                  <Btn
                    variant="outline"
                    size="md"
                    className="w-full sm:w-auto"
                    leadingIcon={<Eye size={16} />}
                    onClick={() => {
                      setSelected(row.id);
                      setExpTab('resumen');
                    }}
                  >
                    Abrir expediente
                  </Btn>
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
