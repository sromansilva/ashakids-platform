import { Star } from 'lucide-react';
import { helpLevels } from './reportFormGuidance';

function getSelectedIndex(value: string | number | null) {
  const storedValue = typeof value === 'number' ? String(value) : value?.trim() ?? '';
  const labelIndex = helpLevels.findIndex((level) => level.value === storedValue);
  if (labelIndex >= 0) return labelIndex;

  if (/^[1-5]$/.test(storedValue)) return Number(storedValue) - 1;
  return -1;
}

export function ReportHelpLevel({ id, value, disabled, onChange }: {
  id: string;
  value: string | number | null;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const storedValue = typeof value === 'number' ? String(value) : value ?? '';
  const selected = helpLevels.find((level) => level.value === storedValue);
  const selectedIndex = getSelectedIndex(value);

  return (
    <fieldset
      disabled={disabled}
      className="space-y-2 text-sm text-[#1C1135] in-data-[role=terapeuta]:space-y-3 in-data-[role=terapeuta]:text-ak-text"
      aria-describedby={`${id}-description`}
    >
      <legend className="font-extrabold text-sm text-[#1C1135] in-data-[role=terapeuta]:text-ak-text">
        Nivel de autosuficiencia
      </legend>
      <div className="flex items-center gap-1 in-data-[role=terapeuta]:grid in-data-[role=terapeuta]:grid-cols-2 in-data-[role=terapeuta]:gap-2 sm:in-data-[role=terapeuta]:grid-cols-5">
        {helpLevels.map((level, index) => {
          const filled = index <= selectedIndex;
          const active = index === selectedIndex;
          return (
            <label
              key={level.value}
              className={`relative cursor-pointer in-data-[role=terapeuta]:flex in-data-[role=terapeuta]:min-w-0 in-data-[role=terapeuta]:flex-col in-data-[role=terapeuta]:items-center in-data-[role=terapeuta]:gap-1.5 in-data-[role=terapeuta]:rounded-ak-control in-data-[role=terapeuta]:border in-data-[role=terapeuta]:border-ak-border-subtle in-data-[role=terapeuta]:border-l-[3px] in-data-[role=terapeuta]:border-l-transparent in-data-[role=terapeuta]:p-2 ${active ? 'in-data-[role=terapeuta]:border-l-ak-select-bar in-data-[role=terapeuta]:bg-ak-accent-soft in-data-[role=terapeuta]:font-bold' : 'in-data-[role=terapeuta]:hover:bg-ak-surface-sunken'}`}
              title={`${index + 1} de 5 estrellas: ${level.value}`}
            >
              <input
                type="radio"
                name={id}
                value={level.value}
                aria-label={level.value}
                checked={active}
                onChange={() => onChange(level.value)}
                onClick={() => {
                  if (active && storedValue !== level.value) onChange(level.value);
                }}
                className="peer sr-only"
              />
              <span className={`grid h-11 w-11 place-items-center rounded-xl transition-colors hover:bg-orange-50 hover:text-orange-500 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-violet-700 peer-disabled:cursor-wait in-data-[role=terapeuta]:hover:bg-ak-accent-soft in-data-[role=terapeuta]:hover:text-ak-accent in-data-[role=terapeuta]:peer-focus-visible:outline-ak-focus ${filled ? 'text-orange-500 in-data-[role=terapeuta]:text-ak-accent' : 'text-[#A79DBB] in-data-[role=terapeuta]:text-ak-text-muted'}`}>
                <Star
                  data-testid="report-help-level-star"
                  data-filled={filled}
                  size={28}
                  strokeWidth={2}
                  fill={filled ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                <span className="sr-only">{index + 1} estrellas · {level.value}</span>
              </span>
              <span className="sr-only in-data-[role=terapeuta]:not-sr-only in-data-[role=terapeuta]:flex in-data-[role=terapeuta]:min-h-8 in-data-[role=terapeuta]:flex-col in-data-[role=terapeuta]:items-center in-data-[role=terapeuta]:text-center">
                <span className="text-xs font-extrabold leading-4 in-data-[role=terapeuta]:text-ak-text">{index + 1}</span>
                <span className="text-xs leading-4 in-data-[role=terapeuta]:text-ak-text-2 max-sm:in-data-[role=terapeuta]:text-base">{level.value}</span>
              </span>
            </label>
          );
        })}
      </div>
      <p id={`${id}-description`} aria-live="polite" className="text-sm text-[#615274] in-data-[role=terapeuta]:max-w-[72ch] in-data-[role=terapeuta]:text-ak-body-read in-data-[role=terapeuta]:text-ak-text-2">
        {selected?.description || (value != null && String(value).trim() ? `Nivel guardado: ${value}. Puedes conservarlo o elegir una de las cinco opciones.` : 'Elige de 1 a 5 estrellas según la autonomía del niño: 1 estrella indica bastante apoyo y 5 estrellas que lo logró por sí solo.')}
      </p>
    </fieldset>
  );
}
