import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PlanNarrative } from '../../frontend/src/shared/presentation/components/common/FamilyTrackingSections';
import { SavedPlanSummary } from '../../frontend/src/shared/presentation/components/common/SavedPlanSummary';
import { parsePlanNarrative } from '../../frontend/src/shared/application/planDraft';
import type { Treatment } from '../../frontend/src/modules/clinica/domain/clinical';

const auth = vi.hoisted(() => ({ role: 'PADRE' }));
vi.mock('@/modules/auth/application/useAuth', () => ({ useAuth: () => auth }));

const description = '[LÍNEA BASE CONFIRMADA]\nSimilitud privada\n[OBJETIVOS TRABAJADOS EN INTRODUCTORIA]\nContexto privado\n[RESULTADOS PREVIOS REVISADOS]\nResultado revisado\n[OBJETIVOS DEL PLAN]\nPracticar';
const plan = { nombre_tratamiento: 'Plan', estado_tratamiento: 'ACTIVO', terapeuta_nombre: 'Terapeuta', descripcion: description } as Treatment;

describe('visibilidad familiar del plan', () => {
  it('oculta el contexto clínico en las dos vistas familiares', () => {
    auth.role = 'PADRE';
    render(<><PlanNarrative description={description} /><SavedPlanSummary plan={plan} narrative={parsePlanNarrative(description)} showPredictionDetails={false} /></>);
    expect(screen.queryByText('Similitud privada')).not.toBeInTheDocument();
    expect(screen.queryByText('Línea base confirmada')).not.toBeInTheDocument();
    expect(screen.queryByText('Resultado revisado')).not.toBeInTheDocument();
    expect(screen.queryByText('Contexto privado')).not.toBeInTheDocument();
    expect(screen.getAllByText('Practicar')).toHaveLength(2);
  });

  it('sustituye el texto antiguo por un mensaje neutral en ambas vistas', () => {
    auth.role = 'PADRE';
    const legacy = 'Notas clínicas antiguas';
    render(<><PlanNarrative description={legacy} /><SavedPlanSummary plan={{ ...plan, descripcion: legacy }} narrative={parsePlanNarrative(legacy)} showPredictionDetails={false} /></>);
    expect(screen.queryByText(legacy)).not.toBeInTheDocument();
    expect(screen.getAllByText('Tu terapeuta te explicará el plan en la próxima sesión.')).toHaveLength(2);
  });

  it('muestra el fallback fuera del dl y sin rótulo de recomendaciones para familias', () => {
    auth.role = 'PADRE';
    const legacy = 'Notas clínicas antiguas';
    const { container } = render(<SavedPlanSummary plan={{ ...plan, descripcion: legacy }} narrative={parsePlanNarrative(legacy)} showPredictionDetails={false} />);
    const fallback = screen.getByText('Tu terapeuta te explicará el plan en la próxima sesión.');
    expect(fallback).toBeInTheDocument();
    expect(fallback.closest('dl')).toBeNull();
    expect(container.querySelector('dl')).not.toHaveTextContent('Tu terapeuta te explicará el plan en la próxima sesión.');
    expect(screen.queryByText('Recomendaciones para la familia')).not.toBeInTheDocument();
  });

  it('conserva todo el contenido para terapeutas, incluso planes antiguos', () => {
    auth.role = 'TERAPEUTA';
    render(<><PlanNarrative description={description} /><SavedPlanSummary plan={plan} narrative={parsePlanNarrative(description)} showPredictionDetails={false} /><PlanNarrative description="Notas clínicas antiguas" /></>);
    expect(screen.getAllByText('Similitud privada')).toHaveLength(2);
    expect(screen.getAllByText('Resultado revisado')).toHaveLength(2);
    expect(screen.getAllByText('Contexto privado')).toHaveLength(2);
    expect(screen.getByText('Notas clínicas antiguas')).toBeInTheDocument();
  });
});
