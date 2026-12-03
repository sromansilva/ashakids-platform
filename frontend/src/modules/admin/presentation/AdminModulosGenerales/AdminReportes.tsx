import { useState } from "react";
import { FileText, Plus, Eye, Download } from "lucide-react";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";

export function AdminReportes() {
  const [dateRange, setDateRange] = useState("julio");
  const reports = [
    { title: "Resumen ejecutivo plataforma",      date: "30 Jul 2026", type: "Ejecutivo",  rows: 142, status: "disponible" },
    { title: "Ingresos y facturación julio",      date: "30 Jul 2026", type: "Financiero", rows: 89,  status: "disponible" },
    { title: "Terapeutas — actividad y sesiones", date: "29 Jul 2026", type: "Terapeutas", rows: 48,  status: "disponible" },
    { title: "Usuarios nuevos por período",       date: "28 Jul 2026", type: "Usuarios",   rows: 42,  status: "disponible" },
    { title: "Sesiones virtuales",date: "27 Jul 2026", type: "Sesiones",   rows: 89,  status: "generando"  },
  ];
  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink mb-1">Centro de Reportes</h2>
          <p className="text-sm text-ink-3 font-medium">Exportación y análisis de datos administrativos</p>
        </div>
        <Btn variant="primary" size="md"><Plus size={13} /> Generar reporte</Btn>
      </div>
      {/* Filter row */}
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <select aria-label="Filtrar por período" value={dateRange} onChange={e => setDateRange(e.target.value)}
          className="px-4 min-h-11 py-2 rounded-2xl border-2 border-line bg-white text-sm font-bold text-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-100 focus-visible:border-violet-500">
          <option value="julio">Julio 2026</option>
          <option value="junio">Junio 2026</option>
          <option value="q2">Q2 2026</option>
        </select>
        <select aria-label="Filtrar por terapeuta" className="px-4 min-h-11 py-2 rounded-2xl border-2 border-line bg-white text-sm font-bold text-ink-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-100 focus-visible:border-violet-500">
          <option>Todos los terapeutas</option>
          <option>Dra. Ana Ruiz</option>
          <option>Lic. Carlos Mendoza</option>
        </select>
        <select aria-label="Filtrar por especialidad" className="px-4 min-h-11 py-2 rounded-2xl border-2 border-line bg-white text-sm font-bold text-ink-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-100 focus-visible:border-violet-500">
          <option>Todas las especialidades</option>
          <option>Terapia de lenguaje</option>
          <option>Articulación y Fonología</option>
        </select>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: "vs mes anterior", val: "+22%",   tone: "teal"   as const, text: "text-teal-800"   },
          { label: "Pagos julio",     val: "—",      tone: "violet" as const, text: "text-violet-800" },
          { label: "Nuevos usuarios", val: "42",     tone: "green"  as const, text: "text-ok-ink"     },
          { label: "Asistencia",      val: "94%",    tone: "orange" as const, text: "text-orange-800" },
        ].map(s => (
          <Crd key={s.label} tone={s.tone} className="p-4">
            <p className={`font-display font-semibold text-xl mb-0.5 ${s.text}`}>{s.val}</p>
            <p className={`text-xs font-bold ${s.text}`}>{s.label}</p>
          </Crd>
        ))}
      </div>
      <Crd>
        <div className="p-5 border-b border-line">
          <h4 className="font-display font-semibold text-ink">Reportes disponibles</h4>
        </div>
        <div className="divide-y divide-line">
          {reports.map((r, i) => (
            <div key={i} className="p-4 flex items-center gap-4 flex-wrap hover:bg-violet-50 transition-colors">
              <div className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                <FileText size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-sm text-ink">{r.title}</p>
                <p className="text-xs text-ink-3 font-medium">{r.date} · {r.rows} registros · {r.type}</p>
              </div>
              <Bdg color={r.status === "disponible" ? "green" : "orange"}>
                {r.status}
              </Bdg>
              {r.status === "disponible" && (
                <div className="flex gap-1">
                  <Btn size="sm" variant="ghost"><Eye size={12} /> Ver</Btn>
                  <Btn size="sm" variant="ghost"><Download size={12} /> PDF</Btn>
                  <Btn size="sm" variant="ghost"><Download size={12} /> CSV</Btn>
                </div>
              )}
            </div>
          ))}
        </div>
      </Crd>
    </div>
  );
}
