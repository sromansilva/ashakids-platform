import { Check } from 'lucide-react';
import { planSteps } from './planForm';

export function PlanStepper({ step, onBack }: { step: number; onBack: (index: number) => void }) {
  return (
    <ol aria-label="Pasos del plan" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {planSteps.map((label, index) => (
        <li key={label}>
          <button
            type="button"
            disabled={index > step}
            aria-current={index === step ? 'step' : undefined}
            onClick={() => { if (index < step) onBack(index); }}
            className={`flex w-full min-h-11 items-center gap-2 rounded-2xl border-2 px-3 py-2 text-left text-xs font-bold transition-colors disabled:cursor-default ${
              index === step
                ? 'border-violet-300 bg-violet-50 text-violet-700'
                : index < step
                  ? 'border-ok/30 bg-ok-soft text-ok-ink'
                  : 'border-line bg-surface text-ink-3'
            }`}
          >
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-surface text-[11px]">
              {index < step ? <Check size={14} /> : index + 1}
            </span>
            <span className="leading-tight">{label}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
