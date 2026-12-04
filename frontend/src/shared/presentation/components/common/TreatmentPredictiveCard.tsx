import { useState } from 'react';
import { Brain, RefreshCw, Sparkles } from 'lucide-react';
import { clinicaService, patientsService, type TreatmentPredictionResponse } from '@/modules/clinica/infrastructure/clinicalService';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { Btn } from './Btn';
import { StateView } from './StateView';

interface TreatmentPredictiveCardProps {
  sessionId: number;
  patientId: number;
  diagnosisCode: number | '';
  diagnosisLabel: string | null;
  phonemeCount: number;
  collaborationScore: number | null;
  weeklyFrequency: number | null;
  /** El terapeuta ya aceptó la sugerencia (las sesiones del plan se rellenaron con ella). */
  applied: boolean;
  onPredictionLoaded: (prediction: TreatmentPredictionResponse) => void;
  onPredictionDismissed: () => void;
  onApplySessions: (sessions: number) => void;
}

function ageInMonths(birthDate?: string): number | null {
  if (!birthDate) return null;
  const [year, month, day] = birthDate.slice(0, 10).split('-').map(Number);
  if (![year, month, day].every(Number.isInteger)) return null;
  const now = new Date();
  let months = (now.getFullYear() - year) * 12 + now.getMonth() + 1 - month;
  if (now.getDate() < day) months -= 1;
  return months >= 0 ? months : null;
}

export function TreatmentPredictiveCard({
  sessionId,
  patientId,
  diagnosisCode,
  diagnosisLabel,
  phonemeCount,
  collaborationScore,
  weeklyFrequency,
  applied,
  onPredictionLoaded,
  onPredictionDismissed,
  onApplySessions,
}: TreatmentPredictiveCardProps) {
  // Sin modelo aprobado el estado es `disponible: false` con HTTP 200: es lo esperado, no un error.
  const status = useRemote(['prognosis-status'], (signal) => clinicaService.prognosisStatus(signal));
  const available = status.data?.disponible === true;
  const patient = useRemote(['treatment-prediction-patient', patientId], (signal) => patientsService.get(patientId, signal), patientId > 0 && available);
  const [loading, setLoading] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [prediction, setPrediction] = useState<TreatmentPredictionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ageMonths = ageInMonths(patient.data?.fecha_nacimiento);

  if (status.isPending) {
    return <p role="status" className="rounded-2xl border border-line bg-surface-2 p-3 text-xs text-ink-2">Consultando la disponibilidad del pronóstico…</p>;
  }
  if (status.error) {
    return <StateView variant="error" message="No pudimos consultar la disponibilidad. Puedes definir las sesiones manualmente." onRetry={() => void status.refetch()} />;
  }
  if (!available) {
    return (
      <p role="note" className="rounded-2xl border border-line bg-surface-2 p-3 text-xs text-ink-2">
        El pronóstico se activará cuando el equipo apruebe un modelo. Puedes definir las sesiones manualmente.
      </p>
    );
  }

  const missing = [
    diagnosisCode === '' ? 'el código diagnóstico preliminar' : null,
    phonemeCount ? null : 'al menos un fonema confirmado en esta sesión',
    collaborationScore ? null : 'el nivel de apoyo del informe',
    weeklyFrequency ? null : 'la frecuencia semanal',
    ageMonths && ageMonths >= 24 && ageMonths <= 180 ? null : 'una edad del perfil entre 24 y 180 meses',
  ].filter((item): item is string => item !== null);

  const fetchPrediction = async () => {
    if (prediction || diagnosisCode === '' || !weeklyFrequency || missing.length) return;
    setLoading(true);
    setError(null);
    try {
      const result = await clinicaService.predictTreatmentPlan({
        id_sesion: sessionId,
        codigo_diagnostico: diagnosisCode,
        frecuencia_semanal: weeklyFrequency,
      });
      setPrediction(result);
      onPredictionLoaded(result);
    } catch {
      setError('No se pudo obtener el pronóstico. Puedes definir las sesiones según tu criterio.');
    } finally {
      setLoading(false);
    }
  };

  const discardPrediction = async () => {
    if (!prediction) return;
    setDiscarding(true);
    setError(null);
    try {
      await clinicaService.discardTreatmentPrediction(prediction.id_prediccion);
      setPrediction(null);
      onPredictionDismissed();
    } catch {
      setError('No se pudo cerrar la sugerencia. Actualiza el estado antes de continuar.');
    } finally {
      setDiscarding(false);
    }
  };

  return (
    <section aria-label="Pronóstico asistido de tratamiento" className="rounded-3xl border-2 border-violet-200 bg-violet-50 p-4">
      <div className="flex items-center gap-2">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-violet-600 text-white"><Brain size={18} /></div>
        <div>
          <h4 className="font-display text-sm font-semibold text-ink">Pronóstico asistido de tratamiento</h4>
          <p className="text-xs text-ink-2">Estimación de apoyo de un modelo aprobado; no es un diagnóstico ni reemplaza tu criterio clínico.</p>
        </div>
      </div>

      {!prediction && (
        <div className="mt-3 space-y-2 text-xs text-ink-2">
          <p>
            Datos: edad {ageMonths ?? '—'} meses · {diagnosisLabel ?? 'código pendiente'} · {phonemeCount || 0} fonema(s) confirmado(s) · colaboración {collaborationScore ?? '—'}/5 · {weeklyFrequency ?? '—'} sesión(es) por semana.
          </p>
          {missing.length > 0 && <p role="note" className="text-warn-ink">Falta: {missing.join(', ')}.</p>}
          <div className="flex justify-end">
            <Btn size="sm" disabled={loading || patient.isPending || missing.length > 0} onClick={() => void fetchPrediction()}>
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              Solicitar pronóstico
            </Btn>
          </div>
        </div>
      )}

      {prediction && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-100 bg-surface p-3">
          <div>
            <p className="font-bold text-violet-800">Sesiones estimadas: {Math.round(prediction.sesiones_estimadas)} (rango {prediction.rango_min}–{prediction.rango_max})</p>
            {prediction.diagnostico_descripcion && <p className="text-xs text-ink-2">Código: {prediction.diagnostico_descripcion}</p>}
            <p className="text-xs text-ink-2">Riesgo de abandono estimado: {prediction.riesgo_desercion}</p>
            {prediction.confianza != null && <p className="text-xs text-ink-2">Confianza del clasificador de riesgo: {Math.round(prediction.confianza * 100)}%.</p>}
            <p className="mt-1 text-xs text-ink-2">{prediction.advertencia_clinica}</p>
            <p className="mt-1 text-[11px] text-ink-3">Modelo {prediction.version_modelo} · {applied ? 'Sugerencia aceptada' : 'Sugerencia sin confirmar'}</p>
            <p className="mt-1 text-[11px] text-ink-3">Puedes ajustar el número de sesiones manualmente; se te pedirá el motivo antes de publicar.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn size="sm" disabled={applied} onClick={() => onApplySessions(Math.round(prediction.sesiones_estimadas))}>
              <Sparkles size={14} />{applied ? 'Sugerencia aceptada' : 'Aceptar sugerencia'}
            </Btn>
            <Btn size="sm" variant="outline" disabled={discarding} onClick={() => void discardPrediction()}>
              {discarding ? 'Descartando…' : 'Descartar'}
            </Btn>
          </div>
        </div>
      )}

      {error && <p role="alert" className="mt-3 text-xs font-medium text-danger-ink">{error}</p>}
    </section>
  );
}
