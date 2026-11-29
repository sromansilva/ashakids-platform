import { useEffect, useState, type CSSProperties } from 'react';
import { Gamepad2 } from 'lucide-react';
import { patientsService, type PhonemeActivityAnalytics } from '@/modules/clinica/infrastructure/clinicalService';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';
import { Notice } from '@/shared/presentation/components/common/Notice';

const dateLabel = (value: string | null) => value
  ? new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium' }).format(new Date(value))
  : 'Sin intentos en este periodo';
const worldLabels: Record<string, string> = {
  HABLA: 'Taller de los Sonidos',
  LENGUAJE: 'La Isla de las Palabras',
  FLUIDEZ: 'Ritmo de las Palabras',
};

export function TerapeutaDatosActividad() {
  const patients = useRemote(['activity-patients'], (signal) => patientsService.list({ limit: 100 }, signal));
  const [patientId, setPatientId] = useState<number | null>(null);
  const activePatients = patients.data?.items.filter((patient) => patient.activo) ?? [];

  useEffect(() => {
    if (activePatients.length && !activePatients.some((patient) => patient.id_paciente === patientId)) {
      setPatientId(activePatients[0].id_paciente);
    }
  }, [activePatients, patientId]);

  const analytics = useRemote<PhonemeActivityAnalytics>(
    ['phoneme-activity-analytics', patientId, 30],
    (signal) => patientsService.phonemeAnalytics(patientId!, 30, signal),
    patientId !== null,
  );
  const selectedPatient = activePatients.find((patient) => patient.id_paciente === patientId);
  const clinicalRows = analytics.data?.resultados_clinicos ?? [];
  const practiceByPhoneme = new Map<string, { attempts: number; correct: number; words: string[]; latest: string | null }>();
  for (const item of analytics.data?.practica_ludica ?? []) {
    const row = practiceByPhoneme.get(item.fonema_objetivo) ?? { attempts: 0, correct: 0, words: [], latest: null };
    row.attempts += item.intentos;
    row.correct += item.respuestas_correctas;
    if (item.intentos) row.words.push(`${worldLabels[item.mundo] ?? item.mundo}: ${item.palabra_objetivo}`);
    if (item.ultima_practica && (!row.latest || item.ultima_practica > row.latest)) row.latest = item.ultima_practica;
    practiceByPhoneme.set(item.fonema_objetivo, row);
  }
  const practiceRows = Array.from(practiceByPhoneme.entries()).map(([phoneme, row]) => ({ fonema_objetivo: phoneme, ...row }));
  const maxPractice = Math.max(1, ...practiceRows.map((row) => row.attempts));
  const maxClinical = Math.max(1, ...clinicalRows.map((row) => row.total));

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 text-ak-text sm:p-6 lg:p-8">
      <header className="rounded-ak-card border border-ak-border-subtle bg-ak-surface-card p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-ak-control bg-ak-accent-soft text-ak-accent-text">
            <Gamepad2 size={24} aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ak-text">Datos de actividad</h1>
            <p className="mt-1 text-sm text-ak-text-2">Seguimiento clínico y práctica de juegos, presentados por separado.</p>
          </div>
        </div>
      </header>

      <Notice tone="info" variant="banner">
        Los resultados clínicos son decisiones registradas por el terapeuta. Los intentos de juego reflejan práctica en casa; no se promedian ni determinan un resultado clínico.
      </Notice>

      <section className="space-y-4 rounded-ak-card border border-ak-border-subtle bg-ak-surface-card p-5 shadow-sm sm:p-6" aria-labelledby="phoneme-activity-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="phoneme-activity-title" className="text-xl font-bold text-ak-text">Actividad por fonema</h2>
            <p className="mt-1 text-sm text-ak-text-2">Decisiones clínicas y práctica de los últimos 30 días.</p>
          </div>
          <label className="min-w-64 text-sm font-bold text-ak-text">
            Paciente
            <select
              value={patientId ?? ''}
              onChange={(event) => setPatientId(event.target.value ? Number(event.target.value) : null)}
              disabled={patients.isPending || !activePatients.length}
              className="mt-1 block min-h-11 w-full rounded-ak-control border border-ak-border-subtle bg-ak-surface px-3 py-2 text-ak-text shadow-sm focus:outline-none focus:ring-2 focus:ring-ak-focus"
            >
              <option value="">Selecciona un paciente</option>
              {activePatients.map((patient) => (
                <option key={patient.id_paciente} value={patient.id_paciente}>
                  {patient.nombres_paciente} {patient.apellidos_paciente}
                </option>
              ))}
            </select>
          </label>
        </div>
        <RemoteFeedback pending={patients.isPending} error={patients.error} retry={() => void patients.refetch()} />
        <RemoteFeedback pending={analytics.isPending} error={analytics.error} retry={() => void analytics.refetch()} />
        {!patients.isPending && !patients.error && !activePatients.length && (
          <p className="rounded-ak-control bg-ak-surface p-4 text-sm text-ak-text-2 border border-ak-border-subtle">No hay pacientes activos vinculados a esta cuenta profesional.</p>
        )}
        {selectedPatient && analytics.data && (
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-ak-control border border-ak-border-subtle bg-ak-surface p-4" aria-label="Resultados clínicos revisados por fonema">
              <h3 className="font-bold text-ak-text">Evaluación clínica</h3>
              <p className="mt-1 text-xs text-ak-text-2">Muestras confirmadas por el terapeuta · {selectedPatient.nombres_paciente}</p>
              <div className="mt-4 space-y-4">
                {clinicalRows.map((row) => (
                  <article key={row.fonema_objetivo}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-bold text-ak-text">{row.fonema_objetivo}</span>
                      <span className="text-xs font-bold text-ak-text-2 tabular-nums">{row.total} muestras revisadas</span>
                    </div>
                    <div className="flex h-2 overflow-hidden rounded-ak-pill bg-ak-surface-sunken" aria-label={`${row.fonema_objetivo}: ${row.alcanzado} alcanzado, ${row.en_proceso} en proceso, ${row.requiere_apoyo} requiere apoyo`}>
                      <span className="bg-emerald-500" style={{ width: `${(row.alcanzado / maxClinical) * 100}%` }} />
                      <span className="bg-amber-400" style={{ width: `${(row.en_proceso / maxClinical) * 100}%` }} />
                      <span className="bg-orange-500" style={{ width: `${(row.requiere_apoyo / maxClinical) * 100}%` }} />
                    </div>
                    <p className="mt-1 text-ak-small text-ak-text-2 tabular-nums">Alcanzado {row.alcanzado} · En proceso {row.en_proceso} · Requiere apoyo {row.requiere_apoyo}</p>
                  </article>
                ))}
              </div>
              {!clinicalRows.some((row) => row.total > 0) && (
                <p className="mt-4 rounded-ak-control bg-ak-surface-card p-3 text-xs text-ak-text-2 border border-ak-border-subtle">Aún no hay muestras con resultado clínico confirmado en este periodo.</p>
              )}
            </section>

            <section className="rounded-ak-control border border-ak-border-subtle bg-ak-surface p-4" aria-label="Práctica lúdica guardada por fonema">
              <h3 className="font-bold text-ak-text">Práctica en juegos</h3>
              <p className="mt-1 text-xs text-ak-text-2">Intentos y aciertos de niveles con corrección automática en La Isla de las Palabras y el Laberinto; no equivalen a logro clínico.</p>
              <div className="mt-4 space-y-4">
                {practiceRows.map((row) => {
                  const width = `${(row.attempts / maxPractice) * 100}%`;
                  return (
                    <article key={row.fonema_objetivo}>
                      <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                        <span className="font-bold text-ak-text">{row.fonema_objetivo}</span>
                        <span className="text-xs font-bold text-ak-text-2 tabular-nums">{row.correct}/{row.attempts} aciertos · {row.attempts ? Math.round(row.correct / row.attempts * 100) : 0}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-ak-pill bg-ak-surface-sunken" role="img" aria-label={`${row.fonema_objetivo}: ${row.attempts} intentos de práctica`}>
                        <span className="block h-full rounded-ak-pill bg-ak-accent" style={{ width } as CSSProperties} />
                      </div>
                      <p className="mt-1 text-ak-small text-ak-text-2 tabular-nums">
                        {row.words.length ? `Palabras y niveles: ${row.words.join(', ')}` : 'Sin intentos guardados'} · {dateLabel(row.latest)}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </section>

      <section className="rounded-ak-card border border-ak-border-subtle bg-ak-surface-card p-5 shadow-sm sm:p-6" aria-labelledby="adaptive-activities-title">
        <h2 id="adaptive-activities-title" className="text-lg font-bold text-ak-text">Participación en actividades adaptativas</h2>
        <p className="mt-1 text-sm text-ak-text-2">Registra juegos completados y su duración. Estas actividades no generan puntuación clínica ni XP.</p>
        {analytics.data?.actividades_adaptativas.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b border-ak-border-subtle text-xs text-ak-text-2">
                <tr>
                  <th className="py-2 pr-3 font-bold">Mundo</th>
                  <th className="py-2 pr-3 font-bold">Juego</th>
                  <th className="py-2 pr-3 font-bold">Completados</th>
                  <th className="py-2 pr-3 font-bold">Tiempo total</th>
                  <th className="py-2 font-bold">Último juego</th>
                </tr>
              </thead>
              <tbody>{analytics.data.actividades_adaptativas.map((activity) => (
                <tr key={`${activity.mundo}:${activity.actividad}`} className="border-b border-ak-border-subtle last:border-0 hover:bg-ak-surface transition-colors">
                  <td className="py-3 pr-3 font-bold text-ak-text">{worldLabels[activity.mundo] ?? activity.mundo}</td>
                  <td className="py-3 pr-3 text-ak-text">{activity.actividad.replace(/^(word|sound|fluency):/, '').replaceAll('_', ' ')}</td>
                  <td className="py-3 pr-3 tabular-nums text-ak-text">{activity.completadas}/{activity.intentos}</td>
                  <td className="py-3 pr-3 tabular-nums text-ak-text">{Math.floor(activity.duracion_segundos / 60)} min {activity.duracion_segundos % 60} s</td>
                  <td className="py-3 text-ak-text-2">{dateLabel(activity.ultima_practica)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="mt-3 rounded-ak-control bg-ak-surface p-3 text-sm text-ak-text-2 border border-ak-border-subtle">Aún no hay actividades adaptativas registradas en este periodo.</p>}
      </section>

      <section className="rounded-ak-card border border-ak-border-subtle bg-ak-surface-card p-5" role="note">
        <h2 className="font-bold text-ak-text">Acceso a las actividades</h2>
        <p className="mt-1 text-sm leading-relaxed text-ak-text-2">
          La familia abre los mundos y juegos desde su Centro Familiar. Aquí se muestran únicamente los intentos que el sistema registra para el paciente seleccionado; la práctica lúdica no se interpreta como avance clínico.
        </p>
      </section>
    </div>
  );
}
