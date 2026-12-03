import { Globe, Heart, Stethoscope, BarChart2, Cpu, Server, Database, Search, Bell } from "lucide-react";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Crd } from "@/shared/presentation/components/common/Crd";

// ─── ASHA Core ────────────────────────────────────────────────────────────────

type ServiceTone = "violet" | "teal" | "orange" | "green" | "plain";

interface ServiceToneStyles {
  tone: ServiceTone;
  badgeColor: "violet" | "teal" | "orange" | "green" | "red";
  text: string;
  bar: string;
  track: string;
}

const TONE_MAP: Record<"violet" | "teal" | "orange" | "green" | "danger", ServiceToneStyles> = {
  violet: { tone: "violet", badgeColor: "violet", text: "text-violet-700", bar: "bg-violet-600", track: "bg-violet-200" },
  teal:   { tone: "teal",   badgeColor: "teal",   text: "text-teal-700",   bar: "bg-teal-600",   track: "bg-teal-200" },
  orange: { tone: "orange", badgeColor: "orange", text: "text-orange-700", bar: "bg-orange-500", track: "bg-orange-200" },
  green:  { tone: "green",  badgeColor: "green",  text: "text-ok-ink",     bar: "bg-ok",         track: "bg-ok-soft" },
  danger: { tone: "plain",  badgeColor: "red",    text: "text-danger-ink", bar: "bg-danger",     track: "bg-danger-soft" },
};

export function AshaCore() {
  const coreStyles = `
    @keyframes asha-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.5)} }
    @keyframes asha-flow  { 0%{transform:translateY(-8px);opacity:0} 40%{opacity:1} 100%{transform:translateY(48px);opacity:0} }
    .core-pulse { animation: asha-pulse 2s ease-in-out infinite; }
    .core-flow  { animation: asha-flow  2.4s ease-in-out infinite; }
  `;

  const statusItems = [
    { label: "API REST",   ok: true  }, { label: "Base de Datos", ok: true  },
    { label: "Correo",     ok: true  },
    { label: "Pagos",      ok: true  }, { label: "Motor de IA",   ok: true  },
    { label: "Red de entrega", ok: true }, { label: "Autenticación", ok: true  },
  ];

  const mainServices = [
    {
      icon: "🤖", label: "ASHI IA", tag: "Inteligencia Artificial", styleKey: "violet" as const,
      status: "Operativo",
      metrics: [{ k: "Consultas hoy", v: "2,847" }, { k: "Tiempo respuesta", v: "98 ms" }, { k: "Uso del día", v: "73%" }, { k: "Modelos activos", v: "3" }],
      bar: 73,
    },
    {
      icon: "📧", label: "Centro de Correos", tag: "Servicio de correo", styleKey: "teal" as const,
      status: "Operativo",
      metrics: [{ k: "Enviados", v: "1,248" }, { k: "Pendientes", v: "12" }, { k: "Fallidos", v: "3" }, { k: "Plantillas", v: "18" }],
      bar: 91,
    },
    {
      icon: "🔔", label: "Notificaciones", tag: "Alertas y avisos", styleKey: "orange" as const,
      status: "Operativo",
      metrics: [{ k: "Enviadas", v: "4,821" }, { k: "Avisos móviles", v: "3,102" }, { k: "Correo", v: "1,248" }, { k: "Recordatorios", v: "471" }],
      bar: 88,
    },
    {
      icon: "💬", label: "Mensajería", tag: "Mensajería interna", styleKey: "violet" as const,
      status: "Operativo",
      metrics: [{ k: "Conversaciones", v: "38" }, { k: "Archivos", v: "142" }, { k: "Mensajes hoy", v: "891" }, { k: "Usuarios en línea", v: "24" }],
      bar: 62,
    },
  ];

  const opsServices = [
    {
      icon: "📄", label: "Gestor de Documentos", tag: "Documentos clínicos", styleKey: "danger" as const,
      metrics: [{ k: "PDFs", v: "487" }, { k: "Archivos", v: "2,341" }, { k: "Reportes", v: "89" }, { k: "Espacio", v: "2.4 GB" }],
      bar: 48,
    },
    {
      icon: "🗓", label: "Agenda", tag: "Programación de citas", styleKey: "violet" as const,
      metrics: [{ k: "Citas prog.", v: "156" }, { k: "Conflictos", v: "2" }, { k: "Recordatorios", v: "48" }, { k: "Sincronizado", v: "Sí" }],
      bar: 82,
    },
    {
      icon: "💳", label: "Módulo de Pagos", tag: "Pagos y cobros", styleKey: "green" as const,
      metrics: [{ k: "Procesados", v: "89" }, { k: "Reembolsos", v: "1" }, { k: "Métodos", v: "3" }, { k: "Estado", v: "activo" }],
      bar: 78,
    },
  ];

  const smartServices = [
    {
      icon: "📊", label: "Analíticas", tag: "Datos e indicadores", styleKey: "violet" as const,
      metrics: [{ k: "Eventos proc.", v: "48,291" }, { k: "Indicadores", v: "24" }, { k: "Reportes auto.", v: "12" }, { k: "Gráficos", v: "38" }],
      bar: 84,
    },
    {
      icon: "🎮", label: "Mundo ASHA", tag: "Actividades lúdicas", styleKey: "orange" as const,
      metrics: [{ k: "Actividades", v: "234" }, { k: "Participación registrada", v: "12,847" }, { k: "Logros", v: "891" }, { k: "Videos", v: "48" }],
      bar: 67,
    },
    {
      icon: "🔐", label: "Centro de Seguridad", tag: "Accesos y registros", styleKey: "danger" as const,
      metrics: [{ k: "Conectados", v: "42" }, { k: "Sesiones", v: "38" }, { k: "Intentos fall.", v: "3" }, { k: "Dispositivos", v: "67" }],
      bar: 99,
    },
  ];

  const eventFlow = [
    { label: "Padre agenda cita",    icon: "👨‍👩‍👧", dotClass: "bg-violet-400", boxClass: "bg-violet-800/80 border-violet-500/50" },
    { label: "Agenda",               icon: "🗓",       dotClass: "bg-teal-400",   boxClass: "bg-violet-800/80 border-teal-400/40" },
    { label: "Módulo de Pagos",      icon: "💳",       dotClass: "bg-ok",         boxClass: "bg-violet-800/80 border-ok/40" },
    { label: "Centro de Correos",    icon: "📧",       dotClass: "bg-teal-400",   boxClass: "bg-violet-800/80 border-teal-400/40" },
    { label: "Notificaciones",       icon: "🔔",       dotClass: "bg-orange-400", boxClass: "bg-violet-800/80 border-orange-400/40" },
    { label: "Calendario",           icon: "📅",       dotClass: "bg-violet-400", boxClass: "bg-violet-800/80 border-violet-400/40" },
    { label: "Terapeuta",            icon: "👩‍⚕️",     dotClass: "bg-pink-world", boxClass: "bg-violet-800/80 border-pink-world/40" },
    { label: "Administrador",        icon: "🛡️",       dotClass: "bg-danger",     boxClass: "bg-violet-800/80 border-danger/40" },
    { label: "Analíticas",           icon: "📊",       dotClass: "bg-violet-300", boxClass: "bg-violet-800/80 border-violet-300/40" },
    { label: "Base de Datos",        icon: "🗄️",       dotClass: "bg-ink-4",      boxClass: "bg-violet-800/80 border-violet-600/50" },
  ];

  const systemMetrics = [
    { label: "CPU",         val: 34, unit: "%",        stroke: "var(--color-ok)",         textClass: "text-ok-ink" },
    { label: "Memoria",     val: 61, unit: "%",        stroke: "var(--color-violet-600)", textClass: "text-violet-700" },
    { label: "API REST",    val: 99, unit: "% activo", stroke: "var(--color-ok)",         textClass: "text-ok-ink" },
    { label: "Base Datos",  val: 98, unit: "% activo", stroke: "var(--color-ok)",         textClass: "text-ok-ink" },
    { label: "Correo",      val: 100,unit: "% activo", stroke: "var(--color-ok)",         textClass: "text-ok-ink" },
    { label: "Pagos",       val: 100,unit: "% activo", stroke: "var(--color-ok)",         textClass: "text-ok-ink" },
    { label: "Motor de IA", val: 97, unit: "% activo", stroke: "var(--color-ok)",         textClass: "text-ok-ink" },
  ];

  const archLayers = [
    { label: "Sitio Público",         icon: <Globe size={16} />,       cardClass: "bg-violet-50 border-violet-200",   iconClass: "text-violet-600" },
    { label: "Centro Familiar",       icon: <Heart size={16} />,       cardClass: "bg-pink-world-soft border-pink-world/30", iconClass: "text-pink-world" },
    { label: "Centro Profesional",    icon: <Stethoscope size={16}/>,  cardClass: "bg-teal-50 border-teal-200",       iconClass: "text-teal-700" },
    { label: "Centro de Operaciones", icon: <BarChart2 size={16} />,   cardClass: "bg-orange-50 border-orange-200",   iconClass: "text-orange-600" },
    { label: "Núcleo ASHA",           icon: <Cpu size={16} />,         cardClass: "bg-violet-100 border-violet-200",  iconClass: "text-violet-700" },
    { label: "API Express",           icon: <Server size={16} />,      cardClass: "bg-surface-2 border-line",         iconClass: "text-ink-2" },
    { label: "PostgreSQL",            icon: <Database size={16} />,    cardClass: "bg-ok-soft border-ok/30",          iconClass: "text-ok-ink" },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <style>{coreStyles}</style>

      {/* ── Header ── */}
      <div className="rounded-3xl p-5 mb-6 relative overflow-hidden bg-violet-900 border-2 border-violet-800">
        <div className="relative z-10">
          <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-9 h-9 rounded-2xl flex items-center justify-center bg-white/15">
                  <Cpu size={18} className="text-white" />
                </div>
                <div>
                  <h1 className="font-display text-xl font-semibold text-white leading-none">Núcleo ASHA</h1>
                  <p className="text-xs font-medium text-white/70 mt-1">Sistema de servicios integrados · v2.4.1</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="core-pulse inline-block w-2 h-2 rounded-full bg-ok" />
                <span className="text-xs font-bold text-ok-soft">Todos los servicios operativos</span>
                <span className="text-xs font-medium ml-2 text-white/60">Última actualización: hace 2 min</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-2xl px-3 py-2 min-h-11 bg-white/10 cursor-pointer">
                <Search size={13} className="text-white/70" />
                <span className="text-xs font-medium text-white/70">Buscar servicios…</span>
              </div>
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-white/10 cursor-pointer">
                <Bell size={15} className="text-white/80" />
              </div>
            </div>
          </div>
          {/* Status strip */}
          <div className="flex flex-wrap gap-2">
            {statusItems.map(s => (
              <div key={s.label} className="flex items-center gap-1.5 rounded-full px-3 py-1 bg-white/10">
                <span className="w-1.5 h-1.5 rounded-full bg-ok inline-block" />
                <span className="text-xs font-medium text-white/80">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Section 1: Servicios Principales ── */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 rounded-full bg-violet-600" />
          <h3 className="font-display font-semibold text-ink">Servicios Principales</h3>
          <Bdg color="violet">4 activos</Bdg>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {mainServices.map(s => {
            const st = TONE_MAP[s.styleKey];
            return (
              <Crd key={s.label} tone={st.tone} onClick={() => {}} className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-2xl">{s.icon}</span>
                  <Bdg color={st.badgeColor}>● {s.status}</Bdg>
                </div>
                <p className="font-bold text-sm text-ink mb-0.5">{s.label}</p>
                <p className="text-xs font-medium text-ink-3 mb-3">{s.tag}</p>
                <div className="grid grid-cols-2 gap-1.5 mb-3">
                  {s.metrics.map(m => (
                    <div key={m.k} className="rounded-xl p-2 bg-surface/80 border border-line/60">
                      <p className="text-xs text-ink-3 font-medium leading-none mb-0.5">{m.k}</p>
                      <p className="font-display font-semibold text-xs text-ink">{m.v}</p>
                    </div>
                  ))}
                </div>
                <div className={`h-1.5 rounded-full overflow-hidden ${st.track}`}>
                  <div className={`h-full rounded-full transition-all ${st.bar}`} style={{ width: `${s.bar}%` }} />
                </div>
                <p className={`text-xs font-bold mt-1 text-right ${st.text}`}>{s.bar}% capacidad</p>
              </Crd>
            );
          })}
        </div>
      </div>

      {/* ── Section 2: Servicios Operativos ── */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 rounded-full bg-teal-600" />
          <h3 className="font-display font-semibold text-ink">Servicios Operativos</h3>
          <Bdg color="teal">4 activos</Bdg>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {opsServices.map(s => {
            const st = TONE_MAP[s.styleKey];
            return (
              <Crd key={s.label} tone={st.tone} onClick={() => {}} className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-2xl">{s.icon}</span>
                  <Bdg color={st.badgeColor}>● Activo</Bdg>
                </div>
                <p className="font-bold text-sm text-ink mb-0.5">{s.label}</p>
                <p className="text-xs font-medium text-ink-3 mb-3">{s.tag}</p>
                <div className="grid grid-cols-2 gap-1.5 mb-3">
                  {s.metrics.map(m => (
                    <div key={m.k} className="rounded-xl p-2 bg-surface/80 border border-line/60">
                      <p className="text-xs text-ink-3 font-medium leading-none mb-0.5">{m.k}</p>
                      <p className="font-display font-semibold text-xs text-ink">{m.v}</p>
                    </div>
                  ))}
                </div>
                <div className={`h-1.5 rounded-full overflow-hidden ${st.track}`}>
                  <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${s.bar}%` }} />
                </div>
                <p className={`text-xs font-bold mt-1 text-right ${st.text}`}>{s.bar}% eficiencia</p>
              </Crd>
            );
          })}
        </div>
      </div>

      {/* ── Section 3: Servicios Inteligentes ── */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 rounded-full bg-orange-500" />
          <h3 className="font-display font-semibold text-ink">Servicios Inteligentes</h3>
          <Bdg color="orange">3 activos</Bdg>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {smartServices.map(s => {
            const st = TONE_MAP[s.styleKey];
            return (
              <Crd key={s.label} tone={st.tone} onClick={() => {}} className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-2xl">{s.icon}</span>
                  <Bdg color={st.badgeColor}>● Activo</Bdg>
                </div>
                <p className="font-bold text-sm text-ink mb-0.5">{s.label}</p>
                <p className="text-xs font-medium text-ink-3 mb-3">{s.tag}</p>
                <div className="grid grid-cols-2 gap-1.5 mb-3">
                  {s.metrics.map(m => (
                    <div key={m.k} className="rounded-xl p-2 bg-surface/80 border border-line/60">
                      <p className="text-xs text-ink-3 font-medium leading-none mb-0.5">{m.k}</p>
                      <p className="font-display font-semibold text-xs text-ink">{m.v}</p>
                    </div>
                  ))}
                </div>
                <div className={`h-1.5 rounded-full overflow-hidden ${st.track}`}>
                  <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${s.bar}%` }} />
                </div>
                <p className={`text-xs font-bold mt-1 text-right ${st.text}`}>{s.bar}% rendimiento</p>
              </Crd>
            );
          })}
        </div>
      </div>

      {/* ── Section 4: Centro de Eventos ASHA ── */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 rounded-full bg-violet-600" />
          <h3 className="font-display font-semibold text-ink">Centro de Eventos ASHA</h3>
        </div>
        <div className="rounded-3xl p-6 overflow-hidden bg-violet-900 border-2 border-violet-800">
          <p className="text-xs font-medium mb-6 text-center text-white/70">
            Ciclo de vida de una cita terapéutica — todos los servicios coordinados automáticamente
          </p>
          <div className="flex flex-col items-center gap-0 max-w-sm mx-auto">
            {eventFlow.map((node, i) => (
              <div key={node.label} className="flex flex-col items-center w-full">
                {/* Node */}
                <div className="flex items-center gap-3 w-full max-w-xs">
                  <div className="flex-1 h-px bg-white/15" />
                  <div className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 min-w-0 border ${node.boxClass}`}>
                    <span className="text-base">{node.icon}</span>
                    <span className="text-xs font-bold text-white whitespace-nowrap">{node.label}</span>
                  </div>
                  <div className="flex-1 h-px bg-white/15" />
                </div>
                {/* Connector */}
                {i < eventFlow.length - 1 && (
                  <div className="flex flex-col items-center my-1" style={{ height: 28 }}>
                    <div className="w-px flex-1 bg-white/25" />
                    <div className={`core-flow w-1.5 h-1.5 rounded-full ${eventFlow[i + 1].dotClass}`} style={{ marginTop: -3 }} />
                  </div>
                )}
              </div>
            ))}
          </div>
          <p className="text-center text-xs font-medium mt-5 text-white/60">
            11 servicios · &lt;200 ms de latencia · 99.98% disponibilidad
          </p>
        </div>
      </div>

      {/* ── Section 5: System Monitor ── */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 rounded-full bg-ok" />
          <h3 className="font-display font-semibold text-ink">Monitoreo del Sistema</h3>
          <Bdg color="green">Todo en verde</Bdg>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {systemMetrics.map(m => (
            <Crd key={m.label} className="p-4 text-center">
              <div className="relative w-12 h-12 mx-auto mb-2">
                <svg viewBox="0 0 36 36" className="w-12 h-12 -rotate-90">
                  <circle cx="18" cy="18" r="15" fill="none" stroke="var(--color-line)" strokeWidth="3" />
                  <circle cx="18" cy="18" r="15" fill="none" stroke={m.stroke} strokeWidth="3"
                    strokeDasharray={`${(m.val / 100) * 94.2} 94.2`} strokeLinecap="round" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-display text-xs font-semibold text-ink">{m.val}</span>
                </div>
              </div>
              <p className="text-xs font-bold text-ink-3">{m.label}</p>
              <p className={`text-xs font-medium ${m.textClass}`}>{m.unit}</p>
            </Crd>
          ))}
        </div>
      </div>

      {/* ── Section 6: Architecture ── */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 rounded-full bg-ink-2" />
          <h3 className="font-display font-semibold text-ink">Arquitectura del Ecosistema</h3>
        </div>
        <Crd className="p-6">
          <div className="flex flex-col items-center gap-0 max-w-lg mx-auto">
            {archLayers.map((layer, i) => (
              <div key={layer.label} className="flex flex-col items-center w-full">
                <div className={`asha-card-interactive flex items-center gap-3 rounded-2xl px-5 py-3 w-full max-w-xs justify-center cursor-pointer border-2 ${layer.cardClass}`}>
                  <span className={layer.iconClass}>{layer.icon}</span>
                  <span className="font-extrabold text-sm text-ink">{layer.label}</span>
                </div>
                {i < archLayers.length - 1 && (
                  <div className="flex flex-col items-center my-1" style={{ height: 24 }}>
                    <div className="w-px flex-1 bg-line-strong" />
                    <svg width="10" height="6" viewBox="0 0 10 6" className="text-ink-3">
                      <path d="M0 0 L5 5 L10 0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>
          <p className="text-center text-xs text-ink-3 font-medium mt-5">
            AshaKids · Arquitectura de servicios · Express + React · PostgreSQL
          </p>
        </Crd>
      </div>
    </div>
  );
}
