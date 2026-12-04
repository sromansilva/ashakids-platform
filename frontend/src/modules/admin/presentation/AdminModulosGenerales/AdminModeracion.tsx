import { Eye, CheckCircle } from "lucide-react";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";

export function AdminModeracion() {
  const incidents = [
    { title: "Reporte de usuario: comentario inapropiado", user: "Anónimo",      date: "29 Jul", severity: "media", status: "pendiente"   },
    { title: "Incidencia técnica: sesión interrumpida",    user: "Laura Gómez",  date: "28 Jul", severity: "alta",  status: "en revisión" },
    { title: "Solicitud de eliminación de cuenta",         user: "Carlos Mendez",date: "27 Jul", severity: "baja",  status: "resuelto"    },
    { title: "Contenido inapropiado reportado",            user: "Sistema",      date: "26 Jul", severity: "media", status: "resuelto"    },
  ];
  const svColor: Record<string, "red" | "orange" | "violet"> = {
    alta: "red",
    media: "orange",
    baja: "violet",
  };
  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <div className="mb-5">
        <h2 className="font-display text-2xl font-semibold text-ink mb-1">Moderación</h2>
        <p className="text-sm text-ink-3 font-medium">Gestión de incidencias y reportes de usuarios</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        {[
          { label: "Pendientes",  val: incidents.filter(i=>i.status==="pendiente").length,  tone: "orange" as const, text: "text-orange-800" },
          { label: "En revisión", val: incidents.filter(i=>i.status==="en revisión").length, tone: "violet" as const, text: "text-violet-800" },
          { label: "Resueltos",   val: incidents.filter(i=>i.status==="resuelto").length,   tone: "green"  as const, text: "text-ok-ink"     },
        ].map(s => (
          <Crd key={s.label} tone={s.tone} className="p-4 text-center">
            <p className={`font-display font-semibold text-2xl ${s.text}`}>{s.val}</p>
            <p className={`text-xs font-bold mt-1 ${s.text}`}>{s.label}</p>
          </Crd>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {incidents.map((item, i) => (
          <Crd key={i} className="p-5">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-sm text-ink mb-1">{item.title}</p>
                <p className="text-xs text-ink-3 font-medium">Reportado por: {item.user} · {item.date}</p>
              </div>
              <div className="flex items-center gap-2">
                <Bdg color={svColor[item.severity] || "violet"}>{item.severity}</Bdg>
                <Bdg color={item.status === "resuelto" ? "green" : item.status === "pendiente" ? "orange" : "violet"}>
                  {item.status}
                </Bdg>
              </div>
            </div>
            {item.status !== "resuelto" && (
              <div className="flex gap-2 mt-3 pt-3 border-t border-line">
                <Btn size="sm" variant="secondary"><Eye size={12} /> Revisar</Btn>
                <Btn size="sm" variant="primary"><CheckCircle size={12} /> Resolver</Btn>
              </div>
            )}
          </Crd>
        ))}
      </div>
    </div>
  );
}
