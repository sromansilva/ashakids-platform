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

const FAMILY_PLAN_FALLBACK = 'Tu terapeuta te explicará el plan en la próxima sesión.';

export function hasUsefulPlanContent(plan: Treatment, visibleNarrative: PlanNarrativeDraft): boolean {
  const hasNarrative = Object.values(visibleNarrative).some((value) => value.trim().length > 0);
  return Boolean(
    plan.nombre_tratamiento?.trim() ||
    plan.area ||
    (plan.mundos_asignados && plan.mundos_asignados.length > 0) ||
    plan.sesiones_recomendadas != null ||
    hasNarrative,
  );
}

export function SavedPlanSummary({ plan, narrative, showPredictionDetails }: {
  plan: Treatment;
  narrative: PlanNarrativeDraft;
  showPredictionDetails: boolean;
}) {
  const { role } = useAuth();
  const rawVisibleNarrative = role === 'PADRE' ? parseFamilyPlanNarrative(plan.descripcion) : narrative;
  const hasFamilyFallback = role === 'PADRE' && rawVisibleNarrative.recommendations.trim() === FAMILY_PLAN_FALLBACK;
  const visibleNarrative: PlanNarrativeDraft = hasFamilyFallback
    ? { ...rawVisibleNarrative, recommendations: '' }
    : rawVisibleNarrative;
  if (role === 'PADRE' && !hasUsefulPlanContent(plan, visibleNarrative)) {
    return null;
  }
  return <section className="@container space-y-3 rounded-3xl border-2 border-line bg-surface-2 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="min-w-0 break-words font-display font-semibold text-ink">{plan.nombre_tratamiento} · {plan.estado_tratamiento}</h3>
    </div>
    <div className="grid grid-cols-1 gap-2 text-sm text-ink-2 @md:grid-cols-2">
      <p className="min-w-0 break-words"><strong>Nombre:</strong> {plan.nombre_tratamiento}</p>
      <p className="min-w-0 break-words"><strong>Área:</strong> {plan.area && areaLabels[plan.area]}</p>
      {plan.sesiones_recomendadas != null && <p className="min-w-0 break-words"><strong>Sesiones:</strong> {plan.sesiones_recomendadas}</p>}
      <p className="min-w-0 break-words"><strong>Mundos:</strong> {plan.mundos_asignados?.map((world) => areaLabels[world]).join(', ')}</p>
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
    <dl className="grid grid-cols-1 gap-3 border-t border-line pt-3 @md:grid-cols-2">
      {Object.entries(planNarrativeLabels).map(([key, label]) => {
        const value = visibleNarrative[key as keyof PlanNarrativeDraft];
        return value.trim() ? <div key={key} className="min-w-0">
          <dt className="text-xs font-bold text-violet-600">{label}</dt>
          <dd className="mt-1 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm text-ink-2">{value}</dd>
        </div> : null;
      })}
    </dl>
    {hasFamilyFallback && (
      <p className="rounded-2xl border border-line bg-surface p-3 text-sm text-ink-2">
        {FAMILY_PLAN_FALLBACK}
      </p>
    )}
    <p className="min-w-0 break-words text-xs text-ink-3">Autor: {plan.terapeuta_nombre} · Mes: {formatPlanMonth(plan.fecha_inicio)} · Sesión #{plan.id_sesion_origen}</p>
  </section>;
}
