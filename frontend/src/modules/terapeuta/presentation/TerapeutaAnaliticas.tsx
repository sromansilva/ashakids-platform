import { useState } from 'react';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { patientsService, sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import { readAllPages } from '@/core/api/readAllPages';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { StateView, getRemoteState } from '@/shared/presentation/components/common/StateView';
import { Users, User, Calendar, BarChart3, TrendingUp } from 'lucide-react';

function period(value: string) {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(new Date(value));
  return {
    year: Number(parts.find((p) => p.type === 'year')?.value),
    month: Number(parts.find((p) => p.type === 'month')?.value),
  };
}

const MONTH_LABELS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];

export function TerapeutaAnaliticas() {
  const query = useRemote(['therapist-analytics'], (signal) =>
    readAllPages((offset) => sessionsService.list({ limit: 100, offset, solo_mias: true }, signal), signal)
  );
  const current = period(new Date().toISOString());
  const [year, setYear] = useState(current.year);
  const [month, setMonth] = useState(0);

  const [evolutionPatient, setEvolutionPatient] = useState(0);
  const rows = query.data ?? [];
  const loadState = getRemoteState(query, {
    onRetry: () => void query.refetch(),
    empty: { title: 'Sin sesiones', description: 'Aún no hay sesiones registradas.' },
    isEmpty: (data) => !data?.length,
    errorMessage: 'No pudimos cargar tus analíticas. Intenta nuevamente.',
    loadingText: 'Cargando analíticas…',
  });
  const years = [...new Set([current.year, ...rows.map((s) => period(s.cita.fecha_hora_inicio).year)])].sort((a, b) => b - a);
  const yearly = rows.filter((s) => period(s.cita.fecha_hora_inicio).year === year);
  const selected = yearly.filter((s) => !month || period(s.cita.fecha_hora_inicio).month === month);
  const attended = selected.filter((s) => s.estado_sesion === 'FINALIZADA' && s.asistencia === 'ASISTIO');

  // Generate 12 months data
  const months = Array.from({ length: 12 }, (_, index) => {
    const count = yearly.filter(
      (s) =>
        s.estado_sesion === 'FINALIZADA' &&
        s.asistencia === 'ASISTIO' &&
        period(s.cita.fecha_hora_inicio).month === index + 1
    ).length;
    return {
      month: index + 1,
      shortLabel: MONTH_LABELS_SHORT[index],
      count,
    };
  });

  const highestMonthCount = Math.max(0, ...months.map((m) => m.count));
  const max = Math.max(2, Math.ceil(highestMonthCount / 2) * 2);
  const axisTicks = [max, max / 2, 0];
  const patientOptions = [...new Map(
    rows
      .filter((s) => s.estado_sesion === 'FINALIZADA' && s.asistencia === 'ASISTIO')
      .map((s) => [s.cita.id_paciente, s.cita.paciente_nombre] as const),
  ).entries()];
  const activePatient = evolutionPatient || patientOptions[0]?.[0] || 0;
  const evolutionQuery = useRemote(
    ['phoneme-evolution', activePatient],
    (signal) => patientsService.phonemeEvolution(activePatient, signal),
    activePatient > 0,
  );
  const evolution = evolutionQuery.data?.sesiones ?? [];
  const evolutionLimited = Boolean(evolutionQuery.data?.limitado);
  const evolutionLimit = evolutionQuery.data?.limite ?? 100;
  const evolutionState = patientOptions.length === 0
    ? ({ variant: 'empty', title: 'Aún no hay pacientes atendidos', description: 'Cuando atiendas a un paciente podrás consultar su evolución aquí.' } as const)
    : getRemoteState(evolutionQuery, {
        onRetry: () => void evolutionQuery.refetch(),
        empty: { title: 'Sin evaluaciones confirmadas', description: 'Aún no hay evaluaciones fonológicas confirmadas para este paciente.' },
        isEmpty: (data) => !data?.sesiones?.length,
        errorMessage: 'No pudimos cargar la evolución fonológica. Intenta nuevamente.',
        loadingText: 'Cargando evolución…',
      });
  const attendedCount = attended.length;
  const uniquePatientsCount = new Set(attended.map((s) => s.cita.id_paciente)).size;
  const missedCount = selected.filter((s) => s.asistencia === 'NO_ASISTIO').length;

  return (
    <div className="therapist-page text-ink">
      <PageShell>
        <PageHeader
          title="Analítica clínica"
          description="Tus sesiones registradas por mes y año."
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              <label htmlFor="analytics-year" className="flex items-center gap-2 text-xs font-bold text-ink-3">
                <span>Año</span>
                <select
                  id="analytics-year"
                  aria-label="Año"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="min-h-11 rounded-2xl border-2 border-line bg-surface px-3.5 py-2 text-xs font-extrabold text-ink focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-100"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>
              <label htmlFor="analytics-month" className="flex items-center gap-2 text-xs font-bold text-ink-3">
                <span>Mes</span>
                <select
                  id="analytics-month"
                  aria-label="Mes"
                  value={month}
                  onChange={(e) => setMonth(Number(e.target.value))}
                  className="min-h-11 rounded-2xl border-2 border-line bg-surface px-3.5 py-2 text-xs font-extrabold text-ink focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-100"
                >
                  <option value={0}>Todos los meses</option>
                  {MONTH_LABELS_SHORT.map((label, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          }
        />

      {loadState ? <StateView {...loadState} /> : <>
      {/* Row 1: KPI Metrics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: 'Sesiones atendidas',
            count: attendedCount,
            icon: Users,
            bg: 'bg-violet-100',
            color: 'text-violet-600',
          },
          {
            label: 'Pacientes atendidos',
            count: uniquePatientsCount,
            icon: User,
            bg: 'bg-teal-100',
            color: 'text-teal-700',
          },
          {
            label: 'Inasistencias',
            count: missedCount,
            icon: Calendar,
            bg: 'bg-orange-100',
            color: 'text-orange-600',
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="asha-card relative flex items-center justify-between overflow-hidden p-4"
          >
            <div className="z-10 flex items-center gap-3.5">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${stat.bg} ${stat.color}`}>
                <stat.icon size={20} />
              </div>
              <div>
                <p className="text-xs font-bold text-ink-2">{stat.label}</p>
                <p className="mt-0.5 font-display text-2xl font-bold tabular-nums text-ink">{stat.count}</p>
              </div>
            </div>
            <div className="pointer-events-none absolute -right-2 -bottom-2 opacity-10">
              <stat.icon size={60} className={stat.color} />
            </div>
          </div>
        ))}
      </div>

      {/* Row 2: Charts side-by-side at xl */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 xl:items-start">
        <div className="asha-card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-2xl bg-violet-50 text-violet-600"><BarChart3 size={18} /></span>
              <div>
                <h2 className="font-display text-base font-bold text-ink">Sesiones atendidas por mes</h2>
                <p className="mt-0.5 text-xs font-semibold text-ink-3">Distribución anual · {year}</p>
              </div>
            </div>
          </div>

          <div className="relative pb-1 pt-5">
            {/* Grid lines */}
            <div className="pointer-events-none absolute inset-x-0 top-5 bottom-10 flex flex-col justify-between">
              {axisTicks.map((tick, index) => (
                <div key={`${tick}-${index}`} className={`relative w-full border-b ${index === axisTicks.length - 1 ? 'border-line' : 'border-dashed border-line'}`}>
                  <span className="absolute -left-0.5 -translate-y-1/2 text-[10px] font-bold text-ink-3">{tick}</span>
                </div>
              ))}
            </div>

            {/* Bars */}
            <div className="relative z-10 grid h-52 grid-cols-12 items-end gap-1 pl-6 sm:h-56 sm:gap-3">
              {months.map((m) => {
                const heightPercent = max > 0 ? (m.count / max) * 100 : 0;
                const hasData = m.count > 0;
                return (
                  <div key={m.month} className="group flex h-full flex-col items-center justify-end">
                    <div className="flex w-full max-w-[44px] flex-1 items-end justify-center">
                      {hasData ? (
                        <div
                          className="relative w-full rounded-t-xl bg-violet-600 transition-all duration-500"
                          style={{ height: `${Math.max(6, heightPercent)}%` }}
                        >
                          <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-extrabold tabular-nums text-violet-600">{m.count}</span>
                        </div>
                      ) : (
                        <div className="relative mb-0.5 h-1 w-2/3 rounded-full bg-line">
                          <span className="sr-only">0</span>
                        </div>
                      )}
                    </div>
                    <span className="mt-2 text-[10px] font-bold text-ink-2 sm:text-[11px]">{m.shortLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Evolución fonológica clínica (solo evaluaciones confirmadas por el terapeuta) */}
        <div className="asha-card p-5">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-violet-50 text-violet-600"><TrendingUp size={18} /></span>
              <div>
                <h2 className="font-display text-base font-bold text-ink">Evolución fonológica por sesión</h2>
                <p className="mt-0.5 text-xs font-semibold text-ink-3">
                  % de evaluaciones clínicas confirmadas por ti con resultado «Alcanzado». No incluye juegos ni el % de similitud de texto.
                </p>
              </div>
            </div>
            {patientOptions.length > 0 && (
              <div className="flex shrink-0 flex-col gap-1">
                <label htmlFor="evolution-patient" className="text-xs font-bold text-ink-3">Paciente</label>
                <select
                  id="evolution-patient"
                  value={activePatient}
                  onChange={(e) => setEvolutionPatient(Number(e.target.value))}
                  className="min-h-11 rounded-2xl border-2 border-line bg-surface px-3.5 py-2 text-xs font-extrabold text-ink focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-100"
                >
                  {patientOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
              </div>
            )}
          </div>
          {evolutionState ? <StateView {...evolutionState} /> : (
            <>
              {evolutionLimited && (
                <p className="mb-3 rounded-2xl border border-warn/30 bg-warn-soft px-3.5 py-2 text-xs font-semibold text-warn-ink" role="note">
                  Mostrando las últimas {evolutionLimit} sesiones con evaluaciones confirmadas.
                </p>
              )}
              <ul className="space-y-2" aria-label="Evolución fonológica por sesión">
              {evolution.map((item) => (
                <li key={item.id_sesion} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-xs sm:grid-cols-[7rem_1fr_auto]">
                  <span className="font-bold text-ink-2">
                    {new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', day: '2-digit', month: 'short' }).format(new Date(item.fecha_hora_inicio))}
                  </span>
                  <span className="h-3 overflow-hidden rounded-full bg-violet-100" role="img" aria-label={`${item.porcentaje_alcanzado} % alcanzado`}>
                    <span className="block h-full rounded-full bg-violet-600" style={{ width: `${item.porcentaje_alcanzado}%` }} />
                  </span>
                  <span className="font-extrabold tabular-nums text-ink">{item.porcentaje_alcanzado} % <span className="font-semibold text-ink-3">({item.alcanzados}/{item.total})</span></span>
                </li>
              ))}
            </ul>
            </>
          )}
        </div>
      </div>
      </>}
      </PageShell>
    </div>
  );
}
