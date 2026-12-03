import { Crd } from "@/shared/presentation/components/common/Crd";

export function AdminAnaliticas() {
  const growthData = [
    { mes: "Feb", usuarios: 142 }, { mes: "Mar", usuarios: 189 }, { mes: "Abr", usuarios: 215 },
    { mes: "May", usuarios: 263 }, { mes: "Jun", usuarios: 298 }, { mes: "Jul", usuarios: 342 },
  ];
  const maxU = 342;
  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h2 className="font-display text-2xl font-semibold text-ink mb-1">Analíticas</h2>
        <p className="text-sm text-ink-3 font-medium">Métricas globales de la plataforma · 2026</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
        {[
          { label: "Usuarios nuevos (Jul)", val: "42",    tone: "violet" as const, valClass: "text-violet-800", trendClass: "text-violet-700", trend: "+35% vs Jun" },
          { label: "Retención mensual",     val: "87%",   tone: "green"  as const, valClass: "text-ok-ink",     trendClass: "text-ok-ink",     trend: "+2% vs Jun"  },
          { label: "Sesiones completadas",  val: "68%",   tone: "teal"   as const, valClass: "text-teal-800",   trendClass: "text-teal-700",   trend: "del total"   },
          { label: "Sesiones virtuales",    val: "100%",  tone: "orange" as const, valClass: "text-orange-800", trendClass: "text-orange-700", trend: "del total"   },
          { label: "Uso Mundo ASHA",        val: "2,834", tone: "violet" as const, valClass: "text-violet-800", trendClass: "text-violet-700", trend: "actividades" },
          { label: "Pagos (simulado)",      val: "—",     tone: "green"  as const, valClass: "text-ok-ink",     trendClass: "text-ok-ink",     trend: "en definición"},
        ].map((s, i) => (
          <Crd key={i} tone={s.tone} className="p-4">
            <p className={`font-display font-semibold text-2xl mb-0.5 tabular-nums ${s.valClass}`}>{s.val}</p>
            <p className="text-xs text-ink-2 font-medium mb-1">{s.label}</p>
            <p className={`text-xs font-bold ${s.trendClass}`}>{s.trend}</p>
          </Crd>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <Crd className="p-5">
          <h4 className="font-display font-semibold text-ink mb-5">Crecimiento de usuarios</h4>
          <div className="flex items-end gap-2 h-36 mb-3">
            {growthData.map((d, i) => {
              const pct = Math.round((d.usuarios / maxU) * 100);
              const isLast = i === growthData.length - 1;
              return (
                <div key={d.mes} className="flex-1 flex flex-col items-center gap-1">
                  <span className={`text-xs font-bold ${isLast ? "text-violet-600" : "text-ink-3"}`}>{d.usuarios}</span>
                  <div className={`w-full rounded-t-xl ${isLast ? "bg-violet-600" : "bg-violet-100"}`} style={{ height: `${pct}%`, minHeight: 6 }} />
                  <span className={`text-xs font-bold ${isLast ? "text-violet-600" : "text-ink-3"}`}>{d.mes}</span>
                </div>
              );
            })}
          </div>
        </Crd>
        <Crd className="p-5">
          <h4 className="font-display font-semibold text-ink mb-4">Distribución de uso por módulo</h4>
          {[
            { label: "Centro Familiar",  val: 78, barClass: "bg-violet-600" },
            { label: "Mundo ASHA",       val: 65, barClass: "bg-violet-400" },
            { label: "ASHA Session",     val: 89, barClass: "bg-teal-600"   },
            { label: "Pagos",            val: 72, barClass: "bg-ok"         },
            { label: "Mensajes",         val: 55, barClass: "bg-orange-500" },
          ].map(a => (
            <div key={a.label} className="mb-3">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-ink-3 font-medium">{a.label}</span>
                <span className="font-extrabold text-ink">{a.val}%</span>
              </div>
              <div className="h-2 rounded-full bg-violet-100">
                <div className={`h-full rounded-full ${a.barClass}`} style={{ width: `${a.val}%` }} />
              </div>
            </div>
          ))}
        </Crd>
      </div>
    </div>
  );
}
