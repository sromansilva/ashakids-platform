import { useEffect, useState } from "react";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";
import { SplitView } from "@/shared/presentation/components/common/SplitView";
import { StateView, remoteErrorMessage } from "@/shared/presentation/components/common/StateView";
import { useRemote } from "@/shared/application/hooks/useRemoteData";
import { sessionsService } from "@/modules/clinica/infrastructure/clinicalService";
import { readAllPages } from "@/core/api/readAllPages";
import { formatDuration } from "@/shared/domain/formatDuration";
import { AdminSesionesDetail } from "./AdminSesionesDetail";
import { AdminSesionesRow, type AdminSesionesRowItem } from "./AdminSesionesRow";

export function AdminSesiones() {
  const [selectedSession, setSelectedSession] = useState<number | null>(null);
  const query = useRemote(["admin-clinical-sessions"], (signal) =>
    readAllPages((offset) => sessionsService.list({ limit: 100, offset }, signal), signal),
  );

  const sessions: AdminSesionesRowItem[] = (query.error ? [] : query.data ?? []).map((s) => ({
    id: s.id_sesion,
    appointmentId: s.id_reserva,
    therapistAv: s.cita.terapeuta_nombre
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join(""),
    therapistColor: "var(--color-violet-600)",
    started: new Date(s.cita.fecha_hora_inicio).toLocaleString("es-PE", { timeZone: "America/Lima" }),
    dur:
      s.fecha_hora_inicio_real && s.fecha_hora_fin_real
        ? formatDuration((Date.parse(s.fecha_hora_fin_real) - Date.parse(s.fecha_hora_inicio_real)) / 60000)
        : "Sin duración final",
    type: s.cita.modalidad === "VIRTUAL" ? "Virtual" : "Presencial",
    status: s.estado_sesion === "EN_CURSO" ? "activa" : s.estado_sesion === "FINALIZADA" ? "finalizada" : "programada",
    raw: s.estado_sesion,
    name: s.cita.paciente_nombre,
    report: s.reporte_disponible,
  }));

  const sel = sessions.find((s) => s.id === selectedSession);
  const ready = query.isSuccess && !query.error;

  useEffect(() => {
    if (selectedSession === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedSession(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedSession]);

  const kpis = [
    { label: "En curso", val: ready ? sessions.filter((s) => s.status === "activa").length : "—", tone: "green" as const, text: "text-ok-ink" },
    { label: "Finalizadas", val: ready ? sessions.filter((s) => s.status === "finalizada").length : "—", tone: "violet" as const, text: "text-violet-800" },
    { label: "Programadas", val: ready ? sessions.filter((s) => s.status === "programada").length : "—", tone: "teal" as const, text: "text-teal-800" },
    { label: "Con reporte", val: ready ? sessions.filter((s) => s.report).length : "—", tone: "orange" as const, text: "text-orange-800" },
  ];

  const listNode =
    ready && sessions.length === 0 ? (
      <StateView
        variant="empty"
        title="Aún no hay atenciones registradas"
        description="Aparecen cuando el terapeuta inicia una sesión de una cita."
      />
    ) : (
      <Crd className="overflow-hidden">
        <div className="px-4 py-2.5 border-b border-line flex items-center justify-between gap-3">
          <h2 className="font-display font-semibold text-base text-ink">Atenciones registradas</h2>
          <Bdg color="green">{sessions.length} registradas</Bdg>
        </div>
        <div className="divide-y divide-line">
          {sessions.map((s) => (
            <AdminSesionesRow
              key={s.id}
              item={s}
              selected={selectedSession === s.id}
              onSelect={(id) => setSelectedSession(selectedSession === id ? null : id)}
            />
          ))}
        </div>
      </Crd>
    );

  return (
    <PageShell>
      <PageHeader
        title="Sesiones: atenciones registradas"
        description="Atenciones clínicas vinculadas a una cita reservada. Para ver las reservas programadas, usa Citas."
        actions={
          <Btn size="sm" variant="outline" onClick={() => void query.refetch()}>
            Actualizar
          </Btn>
        }
      />

      {query.error ? (
        <StateView
          variant="error"
          message={remoteErrorMessage(query.error, "No pudimos cargar las sesiones. Intenta nuevamente.")}
          onRetry={() => void query.refetch()}
        />
      ) : query.isPending ? (
        <StateView variant="loading" text="Cargando sesiones…" />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" aria-label="Resumen de sesiones">
            {kpis.map((s) => (
              <Crd key={s.label} tone={s.tone} className="px-3.5 py-2.5 flex items-center justify-between gap-2 min-h-[52px]">
                <span className={`text-xs font-bold ${s.text}`}>{s.label}</span>
                <span className={`font-display font-semibold text-xl leading-none tabular-nums ${s.text}`}>{s.val}</span>
              </Crd>
            ))}
          </div>

          <SplitView
            list={listNode}
            detail={<AdminSesionesDetail session={sel} onClose={() => setSelectedSession(null)} />}
            detailLabel="Detalle operativo"
          />
        </>
      )}
    </PageShell>
  );
}
