
export function Bdg({ children, color = "violet" }: {
  children: React.ReactNode;
  color?: "violet" | "teal" | "orange" | "pink" | "red" | "gray" | "green";
}) {
  const c = {
    violet: "bg-violet-100 text-violet-800",
    teal:   "bg-teal-100 text-teal-800",
    orange: "bg-orange-100 text-orange-800",
    pink:   "bg-pink-world-soft text-[#B0285A]",
    red:    "bg-danger-soft text-danger-ink",
    gray:   "bg-surface-2 border border-line text-ink-2",
    green:  "bg-ok-soft text-ok-ink",
  };
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1 rounded-full ${c[color]}`}>
      {children}
    </span>
  );
}
