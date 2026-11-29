import { forwardRef, useState, type AriaAttributes, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes, type ButtonHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";

const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ak-focus focus-visible:ring-offset-2 focus-visible:ring-offset-ak-surface-card";
const base = `w-full rounded-ak-control border border-ak-border-strong bg-ak-surface-card px-3 text-ak-text placeholder:text-ak-text-muted text-base sm:text-[15px] ${focus} disabled:cursor-not-allowed disabled:opacity-60 disabled:border-dotted`;
const readOnly = "read-only:border-dashed read-only:bg-ak-surface-sunken read-only:cursor-default";
const invalidClass = "border-ak-danger-border";
type Invalid = { invalid?: boolean };
function isInvalid(invalid: boolean | undefined, aria: AriaAttributes["aria-invalid"]): boolean {
  return invalid === true || aria === true || aria === "true" || aria === "grammar" || aria === "spelling";
}
function ariaInvalidValue(error: boolean, aria: AriaAttributes["aria-invalid"]): AriaAttributes["aria-invalid"] {
  if (!error) return aria;
  return aria === "grammar" || aria === "spelling" ? aria : true;
}

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement>, Invalid {}
export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { className = "", invalid, "aria-invalid": ariaInvalid, type = "text", ...props }, ref,
) {
  const error = isInvalid(invalid, ariaInvalid);
  return <input {...props} ref={ref} type={type} aria-invalid={ariaInvalidValue(error, ariaInvalid)} className={`h-11 sm:h-10 ${base} ${readOnly} ${error ? invalidClass : ""} ${className}`} />;
});

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, Invalid {}
export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { className = "", invalid, "aria-invalid": ariaInvalid, ...props }, ref,
) {
  const error = isInvalid(invalid, ariaInvalid);
  return <textarea {...props} ref={ref} aria-invalid={ariaInvalidValue(error, ariaInvalid)} className={`min-h-11 sm:min-h-10 py-2 resize-y ${base} ${readOnly} ${error ? invalidClass : ""} ${className}`} />;
});

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement>, Invalid {}
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className = "", invalid, "aria-invalid": ariaInvalid, children, ...props }, ref,
) {
  const error = isInvalid(invalid, ariaInvalid);
  return <div className="relative w-full"><select {...props} ref={ref} aria-invalid={ariaInvalidValue(error, ariaInvalid)} className={`h-11 sm:h-10 appearance-none pr-10 ${base} ${error ? invalidClass : ""} ${className}`}>{children}</select><ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ak-text-2" /></div>;
});

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type">, Invalid {}
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { className = "", invalid, "aria-invalid": ariaInvalid, readOnly, onClick, onChange, ...props }, ref,
) {
  const error = isInvalid(invalid, ariaInvalid);
  return <input
    {...props}
    ref={ref}
    type="checkbox"
    readOnly={readOnly}
    aria-readonly={readOnly || undefined}
    aria-invalid={ariaInvalidValue(error, ariaInvalid)}
    onClick={event => {
      if (readOnly) event.preventDefault();
      onClick?.(event);
    }}
    onChange={event => {
      if (readOnly) {
        event.preventDefault();
        return;
      }
      onChange?.(event);
    }}
    className={`h-6 w-6 cursor-pointer rounded-sm border border-ak-border-strong accent-ak-accent ${focus} disabled:cursor-not-allowed disabled:opacity-60 disabled:border-dotted disabled:outline disabled:outline-1 disabled:outline-dotted disabled:outline-ak-border-strong ${readOnly ? "cursor-default border-dashed bg-ak-surface-sunken outline outline-1 outline-dashed outline-ak-border-strong" : ""} ${error ? "border-ak-danger-border outline outline-1 outline-ak-danger-border" : ""} ${className}`}
  />;
});

export interface SwitchProps extends ButtonHTMLAttributes<HTMLButtonElement>, Invalid {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  readOnly?: boolean;
}
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { checked, defaultChecked = false, onCheckedChange, readOnly, invalid, "aria-invalid": ariaInvalid, className = "", disabled, onClick, ...props }, ref,
) {
  const [internal, setInternal] = useState(defaultChecked);
  const active = checked ?? internal;
  const error = isInvalid(invalid, ariaInvalid);
  return <button {...props} ref={ref} type="button" role="switch" aria-checked={active} aria-readonly={readOnly || undefined} aria-invalid={ariaInvalidValue(error, ariaInvalid)} disabled={disabled} onClick={event => { onClick?.(event); if (disabled || readOnly || event.defaultPrevented) return; if (checked === undefined) setInternal(!active); onCheckedChange?.(!active); }} className={`relative inline-flex h-11 w-12 items-center justify-center disabled:cursor-not-allowed disabled:opacity-60 ${focus} ${className}`}>
    <span aria-hidden="true" className={`relative h-6 w-11 rounded-ak-pill border ${active ? "bg-ak-accent border-ak-accent" : "bg-ak-surface-sunken border-ak-border-strong"} ${disabled ? "border-dotted" : readOnly ? "border-dashed" : ""} ${error ? "border-ak-danger-border outline outline-1 outline-ak-danger-border" : ""}`}><span className={`absolute top-0.5 h-[18px] w-[18px] rounded-ak-pill bg-ak-surface-card border border-ak-border-strong ${active ? "right-0.5" : "left-0.5"}`} /></span>
  </button>;
});
