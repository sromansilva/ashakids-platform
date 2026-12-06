import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function Inp({ label, id: inputId, type = "text", placeholder, value, onChange, icon, hint, error, minLength, maxLength, autoComplete }: {
  id?: string;
  label?: string; type?: string; placeholder?: string; value: string;
  onChange: (v: string) => void; icon?: React.ReactNode; hint?: string; error?: string;
  minLength?: number; maxLength?: number; autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  const generatedId = useId();
  const id = inputId ?? generatedId;
  const t = type === "password" ? (show ? "text" : "password") : type;
  return (
    <div className="flex flex-col gap-1.5">
      {label && <label htmlFor={id} className="text-sm font-bold text-ink">{label}</label>}
      <div className="relative">
        {icon && <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4">{icon}</div>}
        <input id={id} aria-invalid={!!error} aria-describedby={hint || error ? `${id}-feedback` : undefined} type={t} placeholder={placeholder} minLength={minLength} maxLength={maxLength} autoComplete={autoComplete} value={value} onChange={e => onChange(e.target.value)}
          className={`w-full min-h-12 rounded-2xl border-2 ${error ? "border-danger" : "border-line"} bg-white px-4 py-3 text-sm text-ink placeholder:text-ink-4 focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-violet-500 transition-all font-medium ${icon ? "pl-11" : ""} ${type === "password" ? "pr-12" : ""}`} />
        {type === "password" && (
          <button
            type="button"
            onClick={() => setShow(s => !s)}
            aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center rounded-xl text-ink-3 hover:text-violet-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 transition-colors cursor-pointer"
          >
            {show ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
          </button>
        )}
      </div>
      {hint && !error && <p id={`${id}-feedback`} className="text-xs text-ink-3 font-medium">{hint}</p>}
      {error && <p id={`${id}-feedback`} className="text-xs text-danger-ink font-medium">{error}</p>}
    </div>
  );
}
