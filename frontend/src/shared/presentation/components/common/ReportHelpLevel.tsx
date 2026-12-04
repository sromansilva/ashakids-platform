import { helpLevels } from './reportFormGuidance';

export function ReportHelpLevel({ id, value, disabled, onChange }: {
  id: string; value: string | null; disabled: boolean; onChange: (value: string) => void;
}) {
  const selected = helpLevels.find(level => level.value === value);
  return <fieldset disabled={disabled} className="space-y-2 text-sm text-ink" aria-describedby={`${id}-description`}>
    <legend className="font-extrabold text-sm text-ink">Nivel de apoyo (1–5)</legend>
    <p className="text-xs text-ink-2">1 = mucho apoyo · 5 = lo logra solo.</p>
    <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
      {helpLevels.map((level, index) => {
        const num = index + 1;
        const active = value === level.value;
        return (
          <label key={level.value} className="relative cursor-pointer" title={`${num} — ${level.value}`}>
            <input
              type="radio"
              name={id}
              value={level.value}
              aria-label={level.value}
              checked={active}
              onChange={() => onChange(level.value)}
              className="peer sr-only"
            />
            <span className={`grid h-11 w-11 place-items-center rounded-2xl border-2 font-display text-base font-bold transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-violet-700 peer-disabled:cursor-wait ${
              active
                ? 'border-violet-700 bg-violet-600 text-white asha-press asha-press-violet'
                : 'border-line bg-surface text-ink-2 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700'
            }`}>
              {num}
            </span>
          </label>
        );
      })}
    </div>
    <p id={`${id}-description`} aria-live="polite" className="text-xs leading-relaxed text-ink-2">
      {selected
        ? `${helpLevels.findIndex(level => level.value === value) + 1} (${selected.value}): ${selected.description}`
        : value
          ? `Nivel guardado: ${value}. Puedes conservarlo o elegir una de las cinco opciones.`
          : '1 = ayuda total · 2 = ayuda alta · 3 = ayuda moderada · 4 = ayuda mínima · 5 = sin ayuda.'}
    </p>
  </fieldset>;
}
