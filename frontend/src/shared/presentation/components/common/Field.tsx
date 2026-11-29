import { useId, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";

export interface FieldProps {
  label: ReactNode;
  id?: string;
  help?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  children: (props: { id: string; describedBy: string | undefined; invalid: boolean }) => ReactNode;
}

export function Field({ label, id, help, error, required = false, children }: FieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hasHelp = help != null && help !== false && help !== "";
  const invalid = error != null && error !== false && error !== "";
  const describedBy = [hasHelp && `${fieldId}-help`, invalid && `${fieldId}-error`].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-ak-small font-bold text-ak-text">
        {label}{required && <span> (obligatorio)</span>}
      </label>
      {children({ id: fieldId, describedBy, invalid })}
      {hasHelp && <p id={`${fieldId}-help`} className="text-ak-small text-ak-text-2">{help}</p>}
      {invalid && <p id={`${fieldId}-error`} role="alert" className="flex items-start gap-1 text-ak-small text-ak-danger-fg"><CircleAlert size={16} aria-hidden="true" />{error}</p>}
    </div>
  );
}
