import { Loader2 } from "lucide-react";


export function Btn({
  children, variant = "primary", size = "md", onClick, className = "", disabled = false, type = "button", title, "aria-label": ariaLabel, loading = false, leadingIcon, trailingIcon, iconOnly = false,
}: {
  children?: React.ReactNode;
  loading?: boolean;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  iconOnly?: boolean;
  variant?: "primary" | "secondary" | "ghost" | "outline" | "cta" | "danger";
  size?: "sm" | "md" | "lg";
  title?: string;
  "aria-label"?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>; className?: string; disabled?: boolean; type?: "button" | "submit";
}) {
  const base = "inline-flex items-center justify-center gap-1.5 font-bold rounded-2xl transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 select-none active:scale-[.97]";
  const sizes = { sm: "text-xs px-3.5 py-1.5", md: "text-sm px-5 py-2.5", lg: "text-base px-7 py-3.5" };
  const variantStyles: Record<string, string> = {
    primary:   "bg-violet-700 text-white hover:bg-violet-800 shadow-sm shadow-violet-200",
    secondary: "bg-violet-100 text-violet-700 hover:bg-violet-200",
    ghost:     "text-[#7C6F9A] hover:bg-violet-50 hover:text-violet-700",
    outline:   "border border-[#E8E5F4] bg-white text-[#1C1135] hover:bg-[#F5F3FF]",
    cta:       "bg-orange-500 text-white hover:bg-orange-600 shadow-sm shadow-orange-200",
    danger:    "bg-red-50 text-red-600 hover:bg-red-100",
  };
  const therapistBase = "in-data-[role=terapeuta]:rounded-ak-control in-data-[role=terapeuta]:shadow-none in-data-[role=terapeuta]:duration-[var(--ak-dur)] in-data-[role=terapeuta]:ease-[var(--ak-ease)] in-data-[role=terapeuta]:motion-reduce:transition-none in-data-[role=terapeuta]:active:scale-100 in-data-[role=terapeuta]:focus-visible:ring-ak-focus in-data-[role=terapeuta]:focus-visible:ring-2 in-data-[role=terapeuta]:focus-visible:ring-offset-2 in-data-[role=terapeuta]:disabled:opacity-100 in-data-[role=terapeuta]:disabled:bg-ak-surface-sunken in-data-[role=terapeuta]:disabled:text-ak-text-disabled in-data-[role=terapeuta]:disabled:border-ak-border";
  const therapistSizes = { sm: "in-data-[role=terapeuta]:min-h-8 in-data-[role=terapeuta]:text-ak-small", md: "in-data-[role=terapeuta]:min-h-10", lg: "in-data-[role=terapeuta]:min-h-12" };
  const therapistVariants = {
    primary: "in-data-[role=terapeuta]:bg-ak-accent in-data-[role=terapeuta]:text-ak-on-accent in-data-[role=terapeuta]:hover:bg-ak-accent-hover in-data-[role=terapeuta]:active:bg-ak-accent-pressed",
    secondary: "in-data-[role=terapeuta]:bg-ak-accent-soft in-data-[role=terapeuta]:text-ak-accent-text in-data-[role=terapeuta]:hover:bg-ak-accent-soft-hover",
    ghost: "in-data-[role=terapeuta]:text-ak-text-2 in-data-[role=terapeuta]:hover:bg-ak-accent-soft in-data-[role=terapeuta]:hover:text-ak-accent-text",
    outline: "in-data-[role=terapeuta]:border-ak-border-strong in-data-[role=terapeuta]:bg-ak-surface-card in-data-[role=terapeuta]:text-ak-text in-data-[role=terapeuta]:hover:bg-ak-accent-soft",
    cta: "in-data-[role=terapeuta]:bg-ak-accent in-data-[role=terapeuta]:text-ak-on-accent in-data-[role=terapeuta]:hover:bg-ak-accent-hover in-data-[role=terapeuta]:active:bg-ak-accent-pressed",
    danger: "in-data-[role=terapeuta]:border in-data-[role=terapeuta]:border-ak-danger-border in-data-[role=terapeuta]:bg-ak-danger-bg in-data-[role=terapeuta]:text-ak-danger-fg in-data-[role=terapeuta]:hover:bg-ak-danger-bg",
  };
  const iconSizes = { sm: "!h-8 !w-8 !p-0", md: "!h-10 !w-10 !p-0", lg: "!h-12 !w-12 !p-0" };
  if (import.meta.env.DEV && iconOnly && !ariaLabel?.trim()) {
    console.warn("Btn: iconOnly requiere un aria-label.");
  }
  return (
    <button type={type} disabled={disabled || loading} aria-busy={loading ? true : undefined} onClick={onClick} title={title} aria-label={ariaLabel}
      className={`${base} ${sizes[size]} ${variantStyles[variant]} ${therapistBase} ${therapistSizes[size]} ${therapistVariants[variant]} ${iconOnly ? iconSizes[size] : ""} ${className}`}>
      {loading
        ? <Loader2 aria-hidden="true" size={16} className="shrink-0 motion-safe:animate-spin" />
        : leadingIcon != null && <span aria-hidden="true" className="inline-flex shrink-0">{leadingIcon}</span>}
      {children}
      {trailingIcon != null && <span aria-hidden="true">{trailingIcon}</span>}
    </button>
  );
}
