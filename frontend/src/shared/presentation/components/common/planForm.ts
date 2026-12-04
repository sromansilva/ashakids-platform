import type { PlanData, WorldArea } from '@/modules/clinica/domain/clinical';

export type PlanFormState = Omit<PlanData, 'area' | 'codigo_diagnostico'> & {
  area: WorldArea | '';
  codigo_diagnostico: number | '';
};

export const emptyPlanForm = (): PlanFormState => ({
  nombre_tratamiento: '',
  descripcion: null,
  area: '',
  mundos_asignados: [],
  sesiones_recomendadas: 0,
  frecuencia_semanal: 0,
  fonemas_priorizados: [],
  codigo_diagnostico: '',
});

export const planSteps = ['Datos del plan', 'Línea base', 'Intervención', 'Recomendaciones'];

export const planInputClass = 'block w-full rounded-2xl border-2 border-line bg-surface px-3 py-2.5 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-violet-500';
