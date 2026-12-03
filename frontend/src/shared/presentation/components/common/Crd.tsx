
type CrdTone = "plain" | "violet" | "orange" | "teal" | "pink" | "green";

const toneStyles: Record<CrdTone, string> = {
  plain:  "asha-card",
  violet: "bg-violet-50 border-2 border-violet-100 rounded-3xl [--card-edge:var(--color-violet-200)] shadow-[0_var(--press)_0_var(--color-violet-200)]",
  orange: "bg-orange-50 border-2 border-orange-100 rounded-3xl [--card-edge:var(--color-orange-200)] shadow-[0_var(--press)_0_var(--color-orange-200)]",
  teal:   "bg-teal-50 border-2 border-teal-100 rounded-3xl [--card-edge:var(--color-teal-200)] shadow-[0_var(--press)_0_var(--color-teal-200)]",
  pink:   "bg-pink-world-soft border-2 border-[#F9C2D6]/60 rounded-3xl [--card-edge:#F9C2D6] shadow-[0_var(--press)_0_#F9C2D6]",
  green:  "bg-ok-soft border-2 border-[#A7E8BE]/60 rounded-3xl [--card-edge:#A7E8BE] shadow-[0_var(--press)_0_#A7E8BE]",
};

type CrdA11yProps = Pick<React.HTMLAttributes<HTMLDivElement>, "id" | "role" | "aria-modal" | "aria-labelledby" | "aria-describedby" | "aria-label" | "aria-live" | "tabIndex">;

export function Crd({ children, className = "", onClick, style, tone = "plain", role, tabIndex, ...a11y }: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
  tone?: CrdTone;
} & CrdA11yProps) {
  const handleKeyDown = onClick
    ? (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }
    : undefined;

  return (
    <div
      onClick={onClick}
      onKeyDown={handleKeyDown}
      {...a11y}
      role={role ?? (onClick ? "button" : undefined)}
      tabIndex={tabIndex ?? (onClick ? 0 : undefined)}
      style={style}
      className={`${toneStyles[tone]} ${onClick ? "asha-card-interactive cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-300 focus-visible:ring-offset-2" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
