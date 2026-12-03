import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { AppointmentRequest } from "@/shared/domain/types/AppointmentRequest";
import { Calendar, ChevronLeft, ChevronRight, Video, X, Clock, Check, MapPin } from "lucide-react";
import { B } from "@/shared/presentation/theme/brand/B";
import { View } from "@/shared/domain/types/navigation";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Av } from "@/shared/presentation/components/common/Av";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";
import { useAppointments } from "@/shared/application/hooks/useAppointments";
import { useWrite } from "@/shared/application/hooks/useRemoteData";
import { appointmentsService } from "@/modules/clinica/infrastructure/clinicalService";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import { SessionActions } from "@/shared/presentation/components/common/SessionActions";

// ─── Calendar helpers ──────────────────────────────────────────────────────────
const MONTHS_ES_SHORT = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
const MONTHS_ES_FULL  = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
const DAY_NAMES_SHORT = ["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"];

function parseCalDate(s: string): Date | null {
  const p = s.trim().split(" ");
  if (p.length !== 3) return null;
  const d = parseInt(p[0]);
  const m = MONTHS_ES_SHORT.findIndex(x => x === p[1]);
  const y = parseInt(p[2]);
  return m === -1 || isNaN(d) || isNaN(y) ? null : new Date(y, m, d);
}
function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function getMondayOf(date: Date): Date {
  const d = new Date(date);
  const dow = d.getDay();
  d.setDate(d.getDate() - (dow === 0 ? 6 : dow - 1));
  return d;
}
function formatWeekRange(monday: Date) {
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const startMonth = MONTHS_ES_SHORT[monday.getMonth()].toLowerCase();
  const endMonth = MONTHS_ES_SHORT[sunday.getMonth()].toLowerCase();
  if (monday.getFullYear() === sunday.getFullYear()) {
    return `${monday.getDate()} ${startMonth} – ${sunday.getDate()} ${endMonth} ${sunday.getFullYear()}`;
  }
  return `${monday.getDate()} ${startMonth} ${monday.getFullYear()} – ${sunday.getDate()} ${endMonth} ${sunday.getFullYear()}`;
}

function hoyLima(): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = Number(parts.find((p) => p.type === "year")?.value);
  const m = Number(parts.find((p) => p.type === "month")?.value) - 1;
  const d = Number(parts.find((p) => p.type === "day")?.value);
  return new Date(y, m, d);
}

function shortPatientName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

// ─── TerapeutaAgenda ──────────────────────────────────────────────────────────

export function TerapeutaAgenda({ go }: { go: (v: View) => void; requests?: AppointmentRequest[]; onRequestUpdate?: (id: number, status: "confirmada" | "rechazada") => void }) {
  const todayLima = hoyLima();
  const { query, appointments: incomingRequests } = useAppointments();
  const [agView, setAgView]       = useState<"dia" | "semana">("semana");
  const [selDate, setSelDate]     = useState<Date>(todayLima);
  const [requestNotice, setRequestNotice] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<null | { id: number; patient: string; time: string; date: string; type: string }>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const detailDialog = useRef<HTMLDivElement>(null);
  const cancelDialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!selectedEvent) return;
    const previous = document.activeElement as HTMLElement | null;
    (showCancelModal ? cancelDialog : detailDialog).current?.querySelector<HTMLElement>('button')?.focus();
    return () => previous?.focus();
  }, [selectedEvent?.id, showCancelModal]);
  function dialogKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') { if (showCancelModal) setShowCancelModal(false); else setSelectedEvent(null); return; }
    if (event.key !== 'Tab') return;
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]'));
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  const selectedAppointment = query.error ? undefined : query.data?.find(a => a.id_reserva === selectedEvent?.id);
  const canCancel = !!selectedAppointment && ['PENDIENTE','CONFIRMADA'].includes(selectedAppointment.estado_reserva) && !selectedAppointment.id_sesion;
  const update = useWrite(({ id, state }: { id: number; state: 'CONFIRMADA' | 'CANCELADA' }) => appointmentsService.state(id, state), () => {
    setRequestNotice('Cambio guardado.');
    void query.refetch();
    setShowCancelModal(false); setSelectedEvent(null);
  });

  const pendingRequests  = incomingRequests.filter(r => r.status === "por confirmar");
  const confirmedApts    = incomingRequests.filter(r => ["confirmada", "completada"].includes(r.status));

  // ── Navigation ──────────────────────────────────────────────────────────────
  function navigate(dir: 1 | -1) {
    setSelDate(d => {
      const next = new Date(d);
      next.setDate(d.getDate() + (agView === "semana" ? dir * 7 : dir));
      return next;
    });
  }

  // ── Week days (Mon–Sun) ─────────────────────────────────────────────────────
  const monday   = getMondayOf(selDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });

  // ── Appointment helpers ─────────────────────────────────────────────────────
  function isCancelled(apt: AppointmentRequest) { return apt.status === 'cancelada'; }

  const weekAppointments = confirmedApts.filter(apt => {
    const d = parseCalDate(apt.date);
    return d && weekDays.some(wd => isSameDay(wd, d)) && !isCancelled(apt);
  });
  const aptHours = weekAppointments.map(a => parseInt(a.time)).filter(h => !isNaN(h));
  const minHour = Math.min(8, ...aptHours);
  const maxHour = Math.max(17, ...aptHours);
  const displayHours = Array.from({ length: maxHour - minHour + 1 }, (_, i) => minHour + i);

  function aptsForSlot(day: Date, hour: number): AppointmentRequest[] {
    return confirmedApts.filter(apt => {
      const d = parseCalDate(apt.date);
      return d && isSameDay(d, day) && parseInt(apt.time) === hour && !isCancelled(apt);
    });
  }

  function aptsForDay(day: Date): AppointmentRequest[] {
    return confirmedApts
      .filter(apt => { const d = parseCalDate(apt.date); return d && isSameDay(d, day) && !isCancelled(apt); })
      .sort((a, b) => a.time.localeCompare(b.time));
  }
  const visibleAppointments = agView === "semana" ? weekAppointments : aptsForDay(selDate);

  // ── Header ─────────────────────────────────────────────────────────────────
  const headerLabel = agView === "semana"
    ? formatWeekRange(monday)
    : `${DAY_NAMES_SHORT[selDate.getDay()]}, ${selDate.getDate()} de ${MONTHS_ES_FULL[selDate.getMonth()]} ${selDate.getFullYear()}`;

  return (
    <div className="text-ink">
      <PageShell>
      <RemoteFeedback pending={query.isPending} error={query.error || update.error} retry={() => void query.refetch()} />
      <PageHeader
        title="Agenda"
        meta={
          <>
            <span className="text-sm font-bold text-ink-2">{headerLabel}</span>
            <Bdg color="violet">
              <Clock size={12} aria-hidden="true" /> Hora de Lima
            </Bdg>
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-line bg-surface px-2.5 py-1 text-xs font-bold text-ink-2">
              <Calendar size={13} className="text-violet-600" aria-hidden="true" />
              {visibleAppointments.length} {visibleAppointments.length === 1 ? 'cita' : 'citas'} {agView === 'semana' ? 'esta semana' : 'este día'}
            </span>
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Día / Semana toggle */}
            <div className="flex rounded-2xl border-2 border-line bg-surface-2 p-1">
              {(["dia", "semana"] as const).map(v => (
                <button
                  key={v}
                  className={`min-h-11 cursor-pointer rounded-xl px-4 py-1.5 text-xs font-extrabold transition-all ${
                    agView === v ? "bg-violet-600 text-white asha-press asha-press-violet" : "text-ink-2 hover:text-ink"
                  }`}
                  onClick={() => setAgView(v)}
                >
                  {v === "dia" ? "Día" : "Semana"}
                </button>
              ))}
            </div>
            {/* Prev / Hoy / Next */}
            <div className="flex items-center gap-1 rounded-2xl border-2 border-line bg-surface px-1 py-1">
              <button
                onClick={() => navigate(-1)}
                className="min-h-11 min-w-11 inline-flex cursor-pointer items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-violet-50"
                aria-label="Anterior"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setSelDate(hoyLima())}
                className="min-h-11 cursor-pointer rounded-xl px-3 text-xs font-extrabold text-ink-2 transition-colors hover:bg-violet-50"
              >
                Hoy
              </button>
              <button
                onClick={() => navigate(1)}
                className="min-h-11 min-w-11 inline-flex cursor-pointer items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-violet-50"
                aria-label="Siguiente"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <Btn size="sm" variant="outline" onClick={() => go("terapeuta/config")}>
              <Clock size={14} className="text-violet-600" />
              Horarios
            </Btn>
          </div>
        }
      />

      {/* ── Notice ── */}
      {requestNotice && (
        <div className="rounded-2xl bg-ok-soft px-4 py-2.5 text-sm font-bold text-ok-ink">✓ {requestNotice}</div>
      )}

      {/* ── Pending requests ── */}
      {pendingRequests.length > 0 && (
        <Crd tone="orange" className="p-3.5">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
              <h3 className="font-display text-sm font-bold text-ink">Solicitudes por confirmar</h3>
              <p className="text-xs font-medium text-ink-2">Las familias pidieron estas citas. Confirma o rechaza cada una.</p>
            </div>
            <Bdg color="orange">{pendingRequests.length} pendientes</Bdg>
          </div>
          <div className="flex flex-col gap-2">
            {pendingRequests.map(req => {
              const initials   = req.child.split(" ").map((p: string) => p[0]).join("").slice(0, 2);
              const parentLabel = req.parent ?? "Tutor";
              return (
                <div key={req.id} className="flex min-h-[52px] flex-wrap items-center gap-3 rounded-2xl border-2 border-orange-200 bg-surface px-3 py-2">
                  <Av initials={initials} color={B.orange} size="sm" />
                  <div className="flex min-w-40 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
                    <p className="text-sm font-extrabold text-ink">{req.child}</p>
                    <p className="text-xs text-ink-3">{parentLabel} · {req.date} · {req.time}</p>
                    <Bdg color={req.type === "presencial" ? "violet" : "teal"}>
                      {req.type === "presencial" ? "Presencial" : "Virtual"}
                    </Bdg>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Btn size="sm" variant="ghost" onClick={() => go("terapeuta/mensajes")}>Más información</Btn>
                    <Btn size="sm" variant="outline" disabled={update.isPending} onClick={() => { void update.submit({ id: req.id, state: 'CANCELADA' }); }}>
                      <X size={12} /> Rechazar
                    </Btn>
                    <Btn size="sm" variant="primary" disabled={update.isPending} onClick={() => { void update.submit({ id: req.id, state: 'CONFIRMADA' }); }}>
                      <Check size={12} /> Aceptar
                    </Btn>
                  </div>
                </div>
              );
            })}
          </div>
        </Crd>
      )}

      {/* ── SEMANA view ── */}
      {agView === "semana" && (
        <Crd className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              {/* Day headers */}
              <div className="grid border-b border-line" style={{ gridTemplateColumns: "68px repeat(7, 1fr)" }}>
                <div className="border-r border-line p-2" />
                {weekDays.map((wd, i) => {
                  const today  = isSameDay(wd, todayLima);
                  const active = isSameDay(wd, selDate);
                  return (
                    <button
                      key={i}
                      className="min-h-11 cursor-pointer border-r border-line px-2 py-2 text-center transition-colors last:border-0 hover:bg-violet-50"
                      onClick={() => { setSelDate(wd); setAgView("dia"); }}
                    >
                      <p className="text-xs font-medium text-ink-2">{DAY_NAMES_SHORT[wd.getDay()]}</p>
                      <p className={`mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-extrabold transition-all
                        ${today ? "bg-violet-600 text-white" : active ? "bg-violet-100 text-violet-700" : "text-ink"}`}>
                        {wd.getDate()}
                      </p>
                    </button>
                  );
                })}
              </div>
              {/* Time grid */}
              <div className="overflow-y-auto xl:max-h-[calc(100dvh-180px)]">
                {displayHours.map(h => {
                  const hourLabel = `${String(h).padStart(2, '0')}:00`;
                  return (
                    <div key={h} className="grid border-b border-line last:border-0" style={{ gridTemplateColumns: "68px repeat(7, 1fr)", minHeight: "52px" }}>
                      <div className="border-r border-line p-2 pr-2.5 pt-2.5 text-right text-xs font-medium text-ink-2">{hourLabel}</div>
                      {weekDays.map((wd, di) => {
                        const slotApts = aptsForSlot(wd, h);
                        return (
                          <div key={di} className="relative border-r border-line last:border-0 p-1 flex flex-col gap-1">
                            {slotApts.map(apt => {
                              const isPresencial = apt.type === "presencial";
                              return (
                                <button key={apt.id} type="button"
                                  title={apt.child}
                                  className={`w-full text-left rounded-2xl border-2 px-2.5 py-1.5 cursor-pointer transition-colors ${
                                    isPresencial
                                      ? "bg-violet-50 border-violet-200 shadow-[0_2px_0_var(--color-violet-200)] hover:bg-violet-100 text-violet-900"
                                      : "bg-teal-50 border-teal-200 shadow-[0_2px_0_var(--color-teal-200)] hover:bg-teal-100 text-teal-900"
                                  }`}
                                  onClick={() => setSelectedEvent({ id: apt.id, patient: apt.child, time: apt.time, date: apt.date, type: apt.type })}
                                >
                                  <p className="text-[11px] font-extrabold truncate">{shortPatientName(apt.child)}</p>
                                  <p className="text-[10px] font-semibold truncate opacity-80">{apt.time}</p>
                                </button>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Crd>
      )}

      {/* ── DÍA view ── */}
      {agView === "dia" && (() => {
        const dayApts = aptsForDay(selDate);
        return (
          <div className="flex flex-col gap-3">
            {dayApts.length === 0 && (
              <Crd className="p-10 flex flex-col items-center gap-3">
                <Calendar size={32} className="text-ink-4" />
                <p className="text-sm font-bold text-ink-3">Sin citas este día</p>
                <p className="text-xs text-ink-3 font-medium">Usa las flechas para navegar a otro día</p>
              </Crd>
            )}
            {dayApts.map((apt, i) => {
              const isPresencial = apt.type === "presencial";
              return (
                <Crd key={i} tone={isPresencial ? "violet" : "teal"} className="p-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                      isPresencial ? "bg-violet-100 text-violet-700" : "bg-teal-100 text-teal-700"
                    }`}>
                      {isPresencial
                        ? <MapPin size={20} aria-hidden="true"/>
                        : <Video size={20} aria-hidden="true" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-extrabold text-ink">{apt.child}</p>
                      <p className="text-xs text-ink-2 font-medium">{apt.time} · {isPresencial ? "Presencial" : "Virtual"}</p>
                    </div>
                    <div className="flex gap-2">
                      <Btn variant={isPresencial ? "primary" : "teal"} onClick={() => setSelectedEvent({ id: apt.id, patient: apt.child, time: apt.time, date: apt.date, type: apt.type })}>
                        Abrir cita
                      </Btn>
                    </div>
                  </div>
                </Crd>
              );
            })}
          </div>
        );
      })()}

      {/* ── Event detail modal ── */}
      {selectedEvent && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" />
          <div ref={detailDialog} role="dialog" aria-modal="true" aria-labelledby="agenda-detail-title" onKeyDown={showCancelModal ? undefined : dialogKeys} className="relative flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border-2 border-line bg-surface">
            <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between border-b border-line bg-surface px-5 py-4 sm:px-6">
              <div>
                <h3 id="agenda-detail-title" className="font-display font-bold text-ink">Detalle de la atención</h3>
              </div>
              <button onClick={() => setSelectedEvent(null)} aria-label="Cerrar" className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-2xl p-2 text-ink-3 transition-colors hover:bg-violet-50 hover:text-violet-600 cursor-pointer"><X size={17} /></button>
            </div>
            <div className="min-h-0 overflow-y-auto p-4 sm:p-6">
              <section className="mb-5 flex flex-col gap-4 rounded-2xl border-2 border-violet-200 bg-violet-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <Av initials={selectedEvent.patient.split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2)} color={B.violet} size="md" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-violet-600">Paciente</p>
                    <p className="break-words text-base font-extrabold text-ink">{selectedEvent.patient}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="rounded-2xl border-2 border-violet-100 bg-surface px-3 py-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-violet-600"><Calendar size={11} aria-hidden="true" /> Fecha</span>
                    <p className="mt-0.5 text-xs font-extrabold text-ink">{selectedEvent.date}</p>
                  </div>
                  <div className="rounded-2xl border-2 border-orange-100 bg-surface px-3 py-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-orange-600"><Clock size={11} aria-hidden="true" /> Hora</span>
                    <p className="mt-0.5 text-xs font-extrabold text-ink">{selectedEvent.time}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 rounded-2xl border-2 px-3 py-2 text-xs font-extrabold ${
                    selectedEvent.type === "presencial"
                      ? "bg-violet-50 text-violet-700 border-violet-200"
                      : "bg-teal-50 text-teal-700 border-teal-200"
                  }`}>
                    {selectedEvent.type === "presencial" ? <MapPin size={13} aria-hidden="true" /> : <Video size={13} aria-hidden="true" />}
                    {selectedEvent.type === "presencial" ? "Presencial" : "Virtual"}
                  </span>
                  {canCancel && <Btn
                    size="sm"
                    variant="danger"
                    onClick={() => setShowCancelModal(true)}
                  >
                    Cancelar cita
                  </Btn>}
                </div>
              </section>
              <SessionActions
                appointmentId={selectedEvent.id}
                compact={true}
                onGoToReports={() => {
                  setSelectedEvent(null);
                  go('terapeuta/reportes');
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ── Cancel modal ── */}
      {showCancelModal && selectedEvent && canCancel && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div ref={cancelDialog} role="dialog" aria-modal="true" aria-labelledby="agenda-cancel-title" onKeyDown={dialogKeys} className="relative bg-surface rounded-3xl border-2 border-line w-full max-w-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-line">
              <h3 id="agenda-cancel-title" className="font-display font-bold text-ink">Cancelar cita</h3>
              <button onClick={() => setShowCancelModal(false)} aria-label="Cerrar" className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-2xl hover:bg-surface-2 text-ink-2 cursor-pointer"><X size={16} /></button>
            </div>
            <div className="p-6">
              <p className="text-sm text-ink-2 mb-3">Vas a cancelar la cita de <strong className="text-ink">{selectedEvent.patient}</strong> del <strong className="text-ink">{selectedEvent.date}</strong> a las <strong className="text-ink">{selectedEvent.time}</strong>.</p>
              <p className="text-xs text-ink-3 mb-4">La cita quedará cancelada y el horario volverá a estar libre en tu agenda. Esta acción no se puede deshacer.</p>
              <RemoteFeedback error={update.error} />
              <div className="flex gap-3">
                <Btn variant="outline" className="flex-1" onClick={() => setShowCancelModal(false)}>
                  Mantener cita
                </Btn>
                <Btn
                  variant="danger"
                  className="flex-1"
                  disabled={update.isPending}
                  onClick={() => {
                    void update.submit({ id: selectedEvent.id, state: 'CANCELADA' });
                  }}
                >
                  Cancelar cita
                </Btn>
              </div>
            </div>
          </div>
        </div>
      )}
      </PageShell>
    </div>
  );
}

