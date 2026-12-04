import { useEffect, useState, type CSSProperties } from 'react';
import { Info } from 'lucide-react';
import { patientsService, type PhonemeActivityAnalytics } from '@/modules/clinica/infrastructure/clinicalService';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';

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
    <div className="text-ink">
      <PageShell>
        <PageHeader
          title="Actividad en casa"
          description="Seguimiento clínico y práctica de juegos, presentados por separado."
          actions={
            <label className="flex items-center gap-2 text-xs font-bold text-ink">
              <span>Paciente</span>
              <select
                value={patientId ?? ''}
                onChange={(event) => setPatientId(event.target.value ? Number(event.target.value) : null)}
                disabled={patients.isPending || !activePatients.length}
                className="min-h-11 min-w-52 rounded-2xl border-2 border-line bg-surface px-3 py-2 text-xs font-extrabold text-ink focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-100"
              >
                <option value="">Selecciona un paciente</option>
                {activePatients.map((patient) => (
                  <option key={patient.id_paciente} value={patient.id_paciente}>
                    {patient.nombres_paciente} {patient.apellidos_paciente}
                  </option>
                ))}
              </select>
            </label>
          }
        />

      <section className="rounded-2xl border-2 border-teal-200 bg-teal-50 p-3.5" role="note">
        <div className="flex items-start gap-3">
          <Info size={18} className="mt-0.5 shrink-0 text-teal-700" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-teal-900">
            Los resultados clínicos son decisiones registradas por el terapeuta. Los intentos de juego reflejan práctica en casa; no se promedian ni determinan un resultado clínico.
          </p>
        </div>
      </section>

      <RemoteFeedback pending={patients.isPending} error={patients.error} retry={() => void patients.refetch()} />
      <RemoteFeedback pending={analytics.isPending} error={analytics.error} retry={() => void analytics.refetch()} />
      {!patients.isPending && !patients.error && !activePatients.length && (
        <p className="rounded-2xl bg-surface-2 p-4 text-sm text-ink-2">No hay pacientes activos vinculados a esta cuenta profesional.</p>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 xl:items-start">
        <section className="asha-card space-y-4 p-5" aria-labelledby="phoneme-activity-title">
          <div>
            <h2 id="phoneme-activity-title" className="font-display text-lg font-bold">Actividad por fonema</h2>
            <p className="mt-0.5 text-xs text-ink-2">Decisiones clínicas y práctica de los últimos 30 días.</p>
          </div>
          {selectedPatient && analytics.data && (
            <div className="grid gap-4 sm:grid-cols-2">
              <section className="rounded-2xl border-2 border-violet-200 bg-violet-50 p-4" aria-label="Resultados clínicos revisados por fonema">
                <h3 className="font-display text-sm font-bold">Evaluación clínica</h3>
                <p className="mt-0.5 text-xs text-ink-2">Muestras confirmadas por el terapeuta · {selectedPatient.nombres_paciente}</p>
                <div className="mt-3 space-y-3">
                  {clinicalRows.map((row) => (
                    <article key={row.fonema_objetivo}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-extrabold">{row.fonema_objetivo}</span>
                        <span className="font-bold text-ink-2">{row.total} muestras revisadas</span>
                      </div>
                      <div className="flex h-2 overflow-hidden rounded-full bg-surface" aria-label={`${row.fonema_objetivo}: ${row.alcanzado} alcanzado, ${row.en_proceso} en proceso, ${row.requiere_apoyo} requiere apoyo`}>
                        <span className="bg-ok" style={{ width: `${(row.alcanzado / maxClinical) * 100}%` }} />
                        <span className="bg-warn" style={{ width: `${(row.en_proceso / maxClinical) * 100}%` }} />
                        <span className="bg-orange-500" style={{ width: `${(row.requiere_apoyo / maxClinical) * 100}%` }} />
                      </div>
                      <p className="mt-1 text-[11px] text-ink-2">Alcanzado {row.alcanzado} · En proceso {row.en_proceso} · Requiere apoyo {row.requiere_apoyo}</p>
                    </article>
                  ))}
                </div>
                {!clinicalRows.some((row) => row.total > 0) && (
                  <p className="mt-3 rounded-2xl bg-surface p-3 text-xs text-ink-2">Aún no hay muestras con resultado clínico confirmado en este periodo.</p>
                )}
              </section>

              <section className="rounded-2xl border-2 border-orange-200 bg-orange-50 p-4" aria-label="Práctica lúdica guardada por fonema">
                <h3 className="font-display text-sm font-bold">Práctica en juegos</h3>
                <p className="mt-0.5 text-xs text-ink-2">Intentos y aciertos de niveles con corrección automática en La Isla de las Palabras y el Laberinto; no equivalen a logro clínico.</p>
                <div className="mt-3 space-y-3">
                  {practiceRows.map((row) => {
                    const width = `${(row.attempts / maxPractice) * 100}%`;
                    return (
                      <article key={row.fonema_objetivo}>
                        <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                          <span className="font-extrabold">{row.fonema_objetivo}</span>
                          <span className="font-bold text-ink-2">{row.correct}/{row.attempts} aciertos · {row.attempts ? Math.round(row.correct / row.attempts * 100) : 0}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-surface" role="img" aria-label={`${row.fonema_objetivo}: ${row.attempts} intentos de práctica`}>
                          <span className="block h-full rounded-full bg-orange-500" style={{ width } as CSSProperties} />
                        </div>
                        <p className="mt-1 text-[11px] text-ink-2">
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

        <div className="space-y-5">
          <section className="asha-card p-5" aria-labelledby="adaptive-activities-title">
            <h2 id="adaptive-activities-title" className="font-display text-lg font-bold">Participación en actividades adaptativas</h2>
            <p className="mt-0.5 text-xs text-ink-2">Registra juegos completados y su duración. Estas actividades no generan puntuación clínica ni XP.</p>
            {analytics.data?.actividades_adaptativas.length ? (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead className="border-b border-line text-ink-2"><tr><th className="py-2 pr-3">Mundo</th><th className="py-2 pr-3">Juego</th><th className="py-2 pr-3">Completados</th><th className="py-2 pr-3">Tiempo total</th><th className="py-2">Último juego</th></tr></thead>
                  <tbody>{analytics.data.actividades_adaptativas.map((activity) => (
                    <tr key={`${activity.mundo}:${activity.actividad}`} className="border-b border-line last:border-0">
                      <td className="py-2.5 pr-3 font-bold">{worldLabels[activity.mundo] ?? activity.mundo}</td>
                      <td className="py-2.5 pr-3">{activity.actividad.replace(/^(word|sound|fluency):/, '').replaceAll('_', ' ')}</td>
                      <td className="py-2.5 pr-3">{activity.completadas}/{activity.intentos}</td>
                      <td className="py-2.5 pr-3">{Math.floor(activity.duracion_segundos / 60)} min {activity.duracion_segundos % 60} s</td>
                      <td className="py-2.5">{dateLabel(activity.ultima_practica)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className="mt-3 rounded-2xl bg-surface-2 p-3 text-xs text-ink-2">Aún no hay actividades adaptativas registradas en este periodo.</p>}
          </section>

          <section className="asha-card p-4" role="note">
            <h2 className="font-display text-sm font-bold">Acceso a las actividades</h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-2">
              La familia abre los mundos y juegos desde su Centro Familiar. Aquí se muestran únicamente los intentos que el sistema registra para el paciente seleccionado; la práctica lúdica no se interpreta como avance clínico.
            </p>
          </section>
        </div>
      </div>
      </PageShell>
    </div>
  );
}
