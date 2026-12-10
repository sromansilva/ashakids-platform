
export function Btn({
  children, variant = "primary", size = "md", onClick, className = "", disabled = false, type = "button", title, "aria-label": ariaLabel, "aria-describedby": ariaDescribedby, "aria-haspopup": ariaHaspopup, "aria-expanded": ariaExpanded,
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "outline" | "cta" | "danger" | "teal";
  size?: "sm" | "md" | "lg";
  title?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-haspopup"?: "dialog" | "menu" | "listbox";
  "aria-expanded"?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>; className?: string; disabled?: boolean; type?: "button" | "submit";
}) {
  const base = "inline-flex items-center justify-center gap-1.5 font-extrabold rounded-2xl transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none disabled:!shadow-none focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-300 focus-visible:ring-offset-2 select-none";
  const sizes = {
    sm: "min-h-11 px-3.5 text-sm",
    md: "min-h-11 px-5 text-[15px]",
    lg: "min-h-12 px-7 text-base font-display",
  };
  const variantStyles: Record<string, string> = {
    primary:   "bg-violet-600 hover:bg-violet-700 text-white asha-press asha-press-violet",
    cta:       "bg-orange-500 hover:bg-orange-600 text-white asha-press asha-press-orange",
    teal:      "bg-teal-500 hover:bg-teal-600 text-white asha-press asha-press-teal",
    secondary: "bg-violet-100 hover:bg-violet-200 text-violet-800 asha-press asha-press-light",
    outline:   "bg-white hover:bg-violet-50 border-2 border-line-strong text-ink asha-press asha-press-light",
    ghost:     "text-ink-2 hover:bg-violet-50 hover:text-violet-700",
    danger:    "bg-danger-soft hover:bg-danger/15 text-danger-ink asha-press asha-press-danger",
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick} title={title} aria-label={ariaLabel} aria-describedby={ariaDescribedby} aria-haspopup={ariaHaspopup} aria-expanded={ariaExpanded}
      className={`${base} ${sizes[size]} ${variantStyles[variant]} ${className}`}>
      {children}
    </button>
  );
}
