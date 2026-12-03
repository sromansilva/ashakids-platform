import { FamilyAppointmentDetail } from "@/shared/presentation/components/common/FamilyAppointmentDetail";
import type { usePadreAgenda } from "@/modules/padre/presentation/Padre/usePadreAgenda";
import { ChevronLeft, ChevronRight, Plus, CalendarDays, Video } from "lucide-react";
import { isMeetingUrl } from "@/shared/presentation/components/common/VirtualMeeting";
import { B } from "@/shared/presentation/theme/brand/B";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Av } from "@/shared/presentation/components/common/Av";
import { Toast } from "@/modules/padre/presentation/Padre/Toast";
import { ConfirmModal } from "@/modules/padre/presentation/Padre/ConfirmModal";
import { MONTHS } from "@/modules/padre/presentation/Padre/MONTHS";
import { DAYS_LABEL } from "@/modules/padre/presentation/Padre/DAYS_LABEL";

type Props = Pick<
  ReturnType<typeof usePadreAgenda>,
  | "toast"
  | "setToast"
  | "cancelId"
  | "cancelApt"
  | "setCancelId"
  | "month"
  | "year"
  | "pendingCount"
  | "setShowNew"
  | "prevMonth"
  | "nextMonth"
  | "firstDay"
  | "daysInMonth"
  | "today"
  | "aptDays"
  | "selDay"
  | "setSelDay"
  | "selectedApts"
  | "waitingApts"
  | "confirmedApts"
  | "expandedReservationIds"
  | "setExpandedReservationIds"
  | "showAllFamily"
  | "setShowAllFamily"
  | "hasMultipleChildren"
  | "childFirstName"
  | "liveSessionById"
>;

export function PadreAgendaMiAgenda({
  toast,
  setToast,
  cancelId,
  cancelApt,
  setCancelId,
  month,
  year,
  pendingCount: _pendingCount,
  setShowNew,
  prevMonth,
  nextMonth,
  firstDay,
  daysInMonth,
  today,
  aptDays,
  selDay,
  setSelDay,
  selectedApts,
  waitingApts,
  confirmedApts,
  expandedReservationIds,
  setExpandedReservationIds,
  showAllFamily: _showAllFamily,
  setShowAllFamily: _setShowAllFamily,
  hasMultipleChildren: _hasMultipleChildren,
  childFirstName: _childFirstName,
  liveSessionById,
}: Props) {
  const currentDay = selDay ?? today.getDate();

  return (
    <div className="space-y-5">
      {toast && <Toast msg={toast} onClose={() => setToast("")} />}
      {cancelId !== null && (
        <ConfirmModal
          title="Cancelar cita"
          desc="¿Estás seguro de que deseas cancelar esta cita? Esta acción no se puede deshacer."
          onConfirm={() => cancelApt(cancelId!)}
          onClose={() => setCancelId(null)}
        />
      )}

      {/* Main Grid: Calendar (left) & Day Appointments (right) */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(360px,440px)_minmax(0,1fr)] gap-6 items-start">
        {/* Left: Calendar Card */}
        <Crd tone="plain" className="p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-ink">
                {MONTHS[month].toLowerCase()} {year}
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={prevMonth}
                  aria-label="Mes anterior"
                  className="min-h-11 min-w-11 grid place-items-center hover:bg-violet-50 text-ink-3 hover:text-violet-600 rounded-2xl transition-colors"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  aria-label="Mes siguiente"
                  className="min-h-11 min-w-11 grid place-items-center hover:bg-violet-50 text-ink-3 hover:text-violet-600 rounded-2xl transition-colors"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            {/* Days header: L M X J V S D */}
            <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs font-black text-ink-3">
              {DAYS_LABEL.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            {/* Days grid */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const isToday =
                  day === today.getDate() &&
                  month === today.getMonth() &&
                  year === today.getFullYear();
                const isSelected = selDay === day || (!selDay && isToday);
                const hasApt = aptDays.has(day);

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelDay(day)}
                    className={`aspect-square flex flex-col items-center justify-center text-sm font-extrabold rounded-2xl transition-colors relative ${
                      isSelected
                        ? "bg-violet-600 text-white asha-press asha-press-violet"
                        : isToday
                        ? "bg-violet-100 text-violet-700"
                        : "hover:bg-violet-50 text-ink"
                    }`}
                  >
                    <span>{day}</span>
                    {hasApt && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                          isSelected ? "bg-white" : "bg-orange-500"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Calendar Legend */}
          <div className="mt-6 pt-4 border-t border-line flex items-center justify-between text-xs font-bold text-ink-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
              <span>Cita agendada</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-violet-600" />
              <span>Hoy</span>
            </div>
          </div>
        </Crd>

        {/* Right: Selected Day Appointments Card */}
        <Crd tone="plain" className="p-4 sm:p-5 flex flex-col justify-between min-h-[320px]">
          <div>
            <div className="flex items-center justify-between gap-2 flex-wrap mb-4 pb-3 border-b border-line">
              <h2 className="font-display text-lg font-bold text-ink">
                Citas del {currentDay} de {MONTHS[month].toLowerCase()} ({selectedApts.length})
              </h2>
              {selDay && (
                <Btn
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelDay(null)}
                >
                  Ver todas
                </Btn>
              )}
            </div>

            {/* List or Empty State */}
            {selectedApts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                {/* 3D Calendar illustration */}
                <div className="relative mb-4 flex items-center justify-center">
                  <div className="w-24 h-24 rounded-3xl bg-violet-50 border-2 border-violet-100 flex items-center justify-center">
                    <CalendarDays size={44} className="text-violet-600" />
                  </div>
                </div>
                <h4 className="font-display text-xl font-bold text-ink mb-1">Sin citas</h4>
                <p className="text-sm text-ink-3 font-medium max-w-xs">
                  No hay citas para este período. ¿Quieres agendar una?
                </p>
                <Btn
                  variant="primary"
                  size="lg"
                  onClick={() => setShowNew(true)}
                  className="mt-5"
                >
                  <Plus size={16} />
                  <span>Agendar cita</span>
                </Btn>
              </div>
            ) : (
              <div className="space-y-3 pr-1 lg:max-h-[min(78vh,760px)] lg:overflow-y-auto">
                {waitingApts.map((apt) => (
                  <div
                    key={apt.id}
                    className="rounded-3xl border-2 border-warn/30 bg-warn-soft/60 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-extrabold text-sm text-ink">
                          {apt.date} · {apt.time}
                        </p>
                        <p className="text-xs text-ink-2 mt-0.5 font-medium">
                          {apt.therapist} · {apt.child} · {apt.type === "presencial" ? "Presencial" : "Virtual"}
                        </p>
                      </div>
                      <Bdg color="orange">Por confirmar</Bdg>
                    </div>
                    <p className="mt-3 text-xs font-medium text-warn-ink">
                      La confirmación corresponde al terapeuta asignado. El estado se actualizará desde el servidor.
                    </p>
                  </div>
                ))}

                {confirmedApts.map((apt) => {
                  const isExpanded = expandedReservationIds.includes(apt.id);
                  const detailsId = `reservation-details-${apt.id}`;
                  const liveInfo = liveSessionById.get(apt.id);
                  const isLive = liveInfo?.estado_sesion === "EN_CURSO";
                  const meetUrl = isLive && isMeetingUrl(liveInfo?.meet_url) ? liveInfo.meet_url : null;
                  return (
                    <div
                      key={apt.id}
                      className="rounded-3xl border-2 border-line bg-surface overflow-hidden transition-colors hover:border-violet-300"
                    >
                      <div className="flex items-center gap-2 pr-3">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedReservationIds((cur) =>
                              cur.includes(apt.id)
                                ? cur.filter((id) => id !== apt.id)
                                : [...cur, apt.id]
                            )
                          }
                          aria-expanded={isExpanded}
                          aria-controls={detailsId}
                          className="min-w-0 flex-1 p-4 flex items-center gap-3 text-left hover:bg-surface-2 transition-colors"
                        >
                          <Av
                            initials={apt.therapist
                              .split(" ")
                              .map((w) => w[0])
                              .join("")
                              .slice(0, 2)}
                            color={B.violet}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-extrabold text-sm text-ink break-words sm:truncate">
                              {apt.date} · {apt.time}
                            </p>
                            <p className="text-xs text-ink-3 font-medium break-words sm:truncate mt-0.5">
                              {apt.therapist} · {apt.child} · {apt.type === "presencial" ? "Presencial" : "Virtual"}
                            </p>
                          </div>
                          <Bdg
                            color={
                              isLive
                                ? "violet"
                                : apt.status === "confirmada"
                                ? "green"
                                : apt.status === "completada"
                                ? "teal"
                                : "orange"
                            }
                          >
                            {isLive
                              ? "En curso"
                              : apt.status === "confirmada"
                              ? "Confirmada"
                              : apt.status === "completada"
                              ? "Finalizada"
                              : "Cancelada"}
                          </Bdg>
                          <ChevronRight
                            size={16}
                            className={`text-ink-3 transition-transform shrink-0 ${
                              isExpanded ? "rotate-90" : ""
                            }`}
                          />
                        </button>
                        {meetUrl && (
                          <a
                            href={meetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl bg-violet-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-violet-700 asha-press asha-press-violet"
                          >
                            <Video size={14} aria-hidden="true" />
                            <span>Entrar</span>
                          </a>
                        )}
                      </div>
                      {isExpanded && (
                        <div
                          id={detailsId}
                          className="border-t border-line p-4 bg-surface-2"
                        >
                          <FamilyAppointmentDetail
                            id={apt.id}
                            cancel={() => setCancelId(apt.id)}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Crd>
      </div>

    </div>
  );
}
