import { Calendar, MapPin, Video } from "lucide-react";
import type { AppointmentRequest } from "@/shared/domain/types/AppointmentRequest";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { DAY_NAMES_SHORT, isSameDay } from "./agenda.utils";

interface SelectedAgendaEvent {
  id: number;
  patient: string;
  time: string;
  date: string;
  type: string;
}

interface TerapeutaAgendaMobileWeekProps {
  weekDays: Date[];
  todayLima: Date;
  selDate: Date;
  aptsForDay: (day: Date) => AppointmentRequest[];
  setSelDate: (date: Date) => void;
  setSelectedEvent: (event: SelectedAgendaEvent) => void;
}

export function TerapeutaAgendaMobileWeek({
  weekDays,
  todayLima,
  selDate,
  aptsForDay,
  setSelDate,
  setSelectedEvent,
}: TerapeutaAgendaMobileWeekProps) {
  return (<div className="flex flex-col gap-3 md:hidden" data-testid="agenda-mobile-week">
            <Crd className="overflow-x-auto p-1">
              <div className="grid w-full min-w-[308px] grid-cols-7 gap-0">
                {weekDays.map((wd, i) => {
                  const today = isSameDay(wd, todayLima);
                  const active = isSameDay(wd, selDate);
                  const count = aptsForDay(wd).length;
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelDate(wd)}
                      className={`flex min-h-12 min-w-11 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 px-0.5 py-1.5 transition-colors ${
                        active
                          ? "border-violet-600 bg-violet-600 text-white"
                          : today
                            ? "border-violet-300 bg-violet-50 text-violet-900"
                            : "border-transparent bg-surface text-ink hover:bg-violet-50"
                      }`}
                    >
                      <span className={`text-[11px] font-bold leading-tight ${active ? "text-violet-100" : "text-ink-2"}`}>
                        {DAY_NAMES_SHORT[wd.getDay()]}
                      </span>
                      <span className="text-sm font-extrabold leading-tight">{wd.getDate()}</span>
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                          count > 0
                            ? active ? "bg-white" : "bg-violet-600"
                            : "bg-transparent"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </Crd>

            {(() => {
              const mobileDayApts = aptsForDay(selDate);
              if (mobileDayApts.length === 0) {
                return (
                  <Crd className="flex flex-col items-center gap-2 p-8 text-center">
                    <Calendar size={28} className="text-ink-4" aria-hidden="true" />
                    <p className="text-sm font-bold text-ink-3">Sin citas este día</p>
                    <p className="text-xs font-medium text-ink-3">Selecciona otro día o usa las flechas para cambiar de semana</p>
                  </Crd>
                );
              }
              return (
                <div className="flex flex-col gap-2.5">
                  {mobileDayApts.map((apt) => {
                    const isPresencial = apt.type === "presencial";
                    return (
                      <button
                        key={apt.id}
                        type="button"
                        onClick={() => setSelectedEvent({ id: apt.id, patient: apt.child, time: apt.time, date: apt.date, type: apt.type })}
                        className={`flex min-h-[56px] w-full cursor-pointer items-center gap-3 rounded-3xl border-2 p-3.5 text-left transition-colors ${
                          isPresencial
                            ? "border-violet-200 bg-violet-50 text-violet-900 shadow-[0_3px_0_var(--color-violet-200)] hover:bg-violet-100"
                            : "border-teal-200 bg-teal-50 text-teal-900 shadow-[0_3px_0_var(--color-teal-200)] hover:bg-teal-100"
                        }`}
                      >
                        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                          isPresencial ? "bg-violet-100 text-violet-700" : "bg-teal-100 text-teal-700"
                        }`}>
                          {isPresencial
                            ? <MapPin size={18} aria-hidden="true" />
                            : <Video size={18} aria-hidden="true" />
                          }
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-extrabold text-ink">{apt.child}</p>
                          <p className="text-xs font-semibold text-ink-2">
                            {apt.time} · {isPresencial ? "Presencial" : "Virtual"}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-extrabold text-violet-700">Ver</span>
                      </button>
                    );
                  })}
                </div>
              );
            })()}
          </div>


  );
}