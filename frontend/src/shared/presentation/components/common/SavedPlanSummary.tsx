import type { Treatment } from '@/modules/clinica/domain/clinical';
import { useAuth } from '@/modules/auth/application/useAuth';
import { parseFamilyPlanNarrative, planNarrativeLabels, type PlanNarrativeDraft } from '@/shared/application/planDraft';
import { areaLabels, predictionDecisionLabels } from './planLabels';

function formatPlanMonth(dateStr?: string | null) {
  if (!dateStr) return 'Sin fecha';
  const parsed = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric', timeZone: 'America/Lima' }).format(parsed);
}

export function SavedPlanSummary({ plan, narrative, showPredictionDetails }: {
  plan: Treatment;
  narrative: PlanNarrativeDraft;
  showPredictionDetails: boolean;
}) {
  const { role } = useAuth();
  const visibleNarrative = role === 'PADRE' ? parseFamilyPlanNarrative(plan.descripcion) : narrative;
  return <section className="space-y-3 rounded-3xl border-2 border-line bg-surface-2 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-display font-semibold text-ink">{plan.nombre_tratamiento} · {plan.estado_tratamiento}</h3>
    </div>
    <div className="grid gap-2 text-sm text-ink-2 sm:grid-cols-2">
      <p><strong>Nombre:</strong> {plan.nombre_tratamiento}</p>
      <p><strong>Área:</strong> {plan.area && areaLabels[plan.area]}</p>
      {plan.sesiones_recomendadas != null && <p><strong>Sesiones:</strong> {plan.sesiones_recomendadas}</p>}
      <p><strong>Mundos:</strong> {plan.mundos_asignados?.map((world) => areaLabels[world]).join(', ')}</p>
    </div>
    {showPredictionDetails && plan.sesiones_modelo_estimadas != null && (
      <section className="space-y-1 rounded-2xl border border-violet-100 bg-violet-50 p-3 text-sm text-ink-2" aria-label="Comparación de pronóstico y sesiones">
        <h4 className="font-display font-semibold text-ink">Pronóstico y avance del plan</h4>
        <p>Modelo: {plan.sesiones_modelo_estimadas} sesiones (rango {plan.modelo_rango_min}–{plan.modelo_rango_max}).</p>
        <p>Plan del terapeuta: {plan.sesiones_recomendadas} · Asistidas: {plan.sesiones_realizadas ?? 0}.</p>
        {plan.riesgo_desercion_modelo && <p>Riesgo estimado de deserción: {plan.riesgo_desercion_modelo}{plan.probabilidad_desercion_modelo != null ? ` (${Math.round(plan.probabilidad_desercion_modelo * 100)}% estimado)` : ''}.</p>}
        {plan.estado_prediccion && <p>Decisión: {predictionDecisionLabels[plan.estado_prediccion]}.</p>}
        {plan.confianza_modelo != null && <p>Confianza calibrada de la clasificación de riesgo: {Math.round(plan.confianza_modelo * 100)}%.</p>}
      </section>
    )}
    <dl className="grid gap-3 border-t border-line pt-3 sm:grid-cols-2">
      {Object.entries(planNarrativeLabels).map(([key, label]) => {
        const value = visibleNarrative[key as keyof PlanNarrativeDraft];
        return value.trim() ? <div key={key}>
          <dt className="text-xs font-bold text-violet-600">{label}</dt>
          <dd className="mt-1 whitespace-pre-wrap text-sm text-ink-2">{value}</dd>
        </div> : null;
      })}
    </dl>
    <p className="text-xs text-ink-3">Autor: {plan.terapeuta_nombre} · Mes: {formatPlanMonth(plan.fecha_inicio)} · Sesión #{plan.id_sesion_origen}</p>
  </section>;
}
