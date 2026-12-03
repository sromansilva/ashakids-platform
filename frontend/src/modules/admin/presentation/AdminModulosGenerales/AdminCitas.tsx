import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";
import { SplitView } from "@/shared/presentation/components/common/SplitView";
import { useAppointments } from "@/shared/application/hooks/useAppointments";
import { StateView, remoteErrorMessage } from "@/shared/presentation/components/common/StateView";
import { SessionActions } from "@/shared/presentation/components/common/SessionActions";
import { formatDuration } from "@/shared/domain/formatDuration";
import { AdminCitasFilters } from "./AdminCitasFilters";
import { AdminCitasRow } from "./AdminCitasRow";

export function AdminCitas() {
  const [statusFilter, setStatusFilter] = useState("todas");
  const [therapistFilter, setTherapistFilter] = useState("");
  const [modalityFilter, setModalityFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const { query } = useAppointments();
  const [detail, setDetail] = useState<number | null>(null);
  const appointments = query.error ? [] : query.data ?? [];
  const therapists = Array.from(new Map(appointments.map((c) => [c.id_terapeuta, c.terapeuta_nombre])).entries()).sort((a, b) =>
    a[1].localeCompare(b[1], "es"),
  );
  const citas = appointments.map((c) => ({
    raw: c,
    id: c.id_reserva,
    patient: c.paciente_nombre,
    therapist: c.terapeuta_nombre,
    date: new Date(c.fecha_hora_inicio).toLocaleString("es-PE", { timeZone: "America/Lima" }),
    type: c.modalidad === "VIRTUAL" ? "Virtual" : "Presencial",
    status: c.estado_reserva.toLowerCase(),
    dur: formatDuration((Date.parse(c.fecha_hora_fin) - Date.parse(c.fecha_hora_inicio)) / 60000),
    av: c.paciente_nombre
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join(""),
    color: "var(--color-violet-600)",
  }));

  const statuses = ["todas", "confirmada", "pendiente", "cancelada", "completada"];
  const invalidRange = !!fromDate && !!toDate && fromDate > toDate;
  const filtered = invalidRange
    ? []
    : citas.filter(
        (c) =>
          (statusFilter === "todas" || c.status === statusFilter) &&
          (!therapistFilter || String(c.raw.id_terapeuta) === therapistFilter) &&
          (!modalityFilter || c.raw.modalidad === modalityFilter) &&
          (!fromDate || Date.parse(c.raw.fecha_hora_inicio) >= Date.parse(`${fromDate}T00:00:00-05:00`)) &&
          (!toDate || Date.parse(c.raw.fecha_hora_inicio) <= Date.parse(`${toDate}T23:59:59.999-05:00`)),
      );
  const noData = !!query.error || query.isPending;
  const clearFilters = () => {
    setStatusFilter("todas");
    setTherapistFilter("");
    setModalityFilter("");
    setFromDate("");
    setToDate("");
  };

  useEffect(() => {
    if (detail === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDetail(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [detail]);

  const kpis = [
    { label: "Total", val: noData ? "—" : citas.length, tone: "violet" as const, valClass: "text-violet-800", lblClass: "text-violet-700" },
    { label: "Confirmadas", val: noData ? "—" : citas.filter((c) => c.status === "confirmada").length, tone: "green" as const, valClass: "text-ok-ink", lblClass: "text-ok-ink" },
    { label: "Pendientes", val: noData ? "—" : citas.filter((c) => c.status === "pendiente").length, tone: "orange" as const, valClass: "text-orange-800", lblClass: "text-orange-700" },
    { label: "Completadas", val: noData ? "—" : citas.filter((c) => c.status === "completada").length, tone: "teal" as const, valClass: "text-teal-800", lblClass: "text-teal-700" },
    { label: "Canceladas", val: noData ? "—" : citas.filter((c) => c.status === "cancelada").length, tone: "plain" as const, valClass: "text-danger-ink", lblClass: "text-danger-ink" },
  ];

  const listNode = (
    <div className="flex flex-col gap-3 min-w-0">
      {!invalidRange && citas.length === 0 && (
        <>
          <p className="text-xs font-bold text-ink-2" role="status">
            Mostrando {filtered.length} de {citas.length} citas.
          </p>
          <StateView variant="empty" title="Aún no hay citas" description="Cuando una familia agende una cita, aparecerá aquí." />
        </>
      )}
      {!invalidRange && citas.length > 0 && filtered.length === 0 && (
        <>
          <p className="text-xs font-bold text-ink-2" role="status">
            Mostrando {filtered.length} de {citas.length} citas.
          </p>
          <StateView
            variant="no-results"
            title="No hay citas con estos filtros"
            description="Prueba con otras fechas, otro terapeuta u otro estado."
            onClearFilters={clearFilters}
          />
        </>
      )}
      {filtered.length > 0 && (
        <Crd className="overflow-hidden">
          <div className="px-4 py-2.5 border-b border-line flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-ink-2" role="status">
              Mostrando {filtered.length} de {citas.length} citas.
            </p>
          </div>
          <div className={`divide-y divide-line ${detail === null ? "xl:max-h-[calc(100dvh-310px)] xl:overflow-y-auto" : ""}`}>
            {filtered.map((c) => (
              <AdminCitasRow
                key={c.id}
                item={c}
                selected={detail === c.id}
                compact={detail !== null}
                onSelect={(id) => setDetail(detail === id ? null : id)}
              />
            ))}
          </div>
        </Crd>
      )}
    </div>
  );

  const detailNode =
    detail !== null ? (
      <Crd role="region" aria-label="Detalle de cita" className="p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="font-display font-semibold text-base text-ink">Detalle de cita</h2>
          <button
            type="button"
            aria-label="Cerrar"
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-2xl text-ink-3 hover:bg-violet-50 hover:text-ink cursor-pointer"
            onClick={() => setDetail(null)}
          >
            <X size={16} />
          </button>
        </div>
        <SessionActions appointmentId={detail} />
      </Crd>
    ) : undefined;

  return (
    <PageShell>
      <PageHeader
        title="Citas: reservas programadas"
        description="Reservas de todos los terapeutas y su estado. Las atenciones ya registradas están en Sesiones."
        actions={
          <Btn size="sm" variant="outline" onClick={() => void query.refetch()}>
            Actualizar
          </Btn>
        }
      />

      {query.error ? (
        <StateView
          variant="error"
          message={remoteErrorMessage(query.error, "No pudimos cargar las citas. Las cifras no se muestran hasta que se carguen.")}
          onRetry={() => void query.refetch()}
        />
      ) : query.isPending ? (
        <StateView variant="loading" text="Cargando citas…" />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5" aria-label="Resumen de citas cargadas">
            {kpis.map((s) => (
              <Crd key={s.label} tone={s.tone} className="px-3.5 py-2.5 flex items-center justify-between gap-2 min-h-[52px]">
                <span className={`text-xs font-bold ${s.lblClass}`}>{s.label}</span>
                <span className={`font-display font-semibold text-xl leading-none tabular-nums ${s.valClass}`}>{s.val}</span>
              </Crd>
            ))}
          </div>

          <AdminCitasFilters
            therapists={therapists}
            therapistFilter={therapistFilter}
            onTherapistChange={setTherapistFilter}
            modalityFilter={modalityFilter}
            onModalityChange={setModalityFilter}
            fromDate={fromDate}
            onFromDateChange={setFromDate}
            toDate={toDate}
            onToDateChange={setToDate}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            statuses={statuses}
            invalidRange={invalidRange}
            onClearFilters={clearFilters}
          />

          <SplitView list={listNode} detail={detailNode} detailLabel="Detalle de cita" />
        </>
      )}
    </PageShell>
  );
}
