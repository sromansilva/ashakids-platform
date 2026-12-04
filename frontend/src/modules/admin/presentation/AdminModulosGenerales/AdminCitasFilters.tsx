import { Btn } from "@/shared/presentation/components/common/Btn";
import { reservationStatusLabel } from "@/shared/domain/statusLabels";

type TherapistOption = [number, string];

export interface AdminCitasFiltersProps {
  therapists: TherapistOption[];
  therapistFilter: string;
  onTherapistChange: (value: string) => void;
  modalityFilter: string;
  onModalityChange: (value: string) => void;
  fromDate: string;
  onFromDateChange: (value: string) => void;
  toDate: string;
  onToDateChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (value: string) => void;
  statuses: readonly string[];
  invalidRange: boolean;
  onClearFilters: () => void;
}

const fieldClass =
  "w-full min-h-11 rounded-2xl border-2 border-line bg-surface px-2.5 py-2 text-xs font-semibold text-ink focus-visible:outline-none focus-visible:border-violet-500 focus-visible:ring-4 focus-visible:ring-violet-100";

export function AdminCitasFilters({
  therapists,
  therapistFilter,
  onTherapistChange,
  modalityFilter,
  onModalityChange,
  fromDate,
  onFromDateChange,
  toDate,
  onToDateChange,
  statusFilter,
  onStatusChange,
  statuses,
  invalidRange,
  onClearFilters,
}: AdminCitasFiltersProps) {
  return (
    <div className="asha-card p-3">
      <div className="flex flex-wrap xl:flex-nowrap items-end gap-2">
        <label className="flex flex-col gap-1 text-xs font-bold text-ink-2 min-w-[140px] flex-1 xl:flex-initial xl:w-44">
          Terapeuta
          <select className={fieldClass} value={therapistFilter} onChange={(e) => onTherapistChange(e.target.value)}>
            <option value="">Todos los terapeutas</option>
            {therapists.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold text-ink-2 min-w-[130px] flex-1 xl:flex-initial xl:w-40">
          Modalidad
          <select className={fieldClass} value={modalityFilter} onChange={(e) => onModalityChange(e.target.value)}>
            <option value="">Todas las modalidades</option>
            <option value="PRESENCIAL">Presencial</option>
            <option value="VIRTUAL">Virtual</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold text-ink-2 min-w-[130px] flex-1 xl:flex-initial xl:w-36">
          Desde
          <input
            type="date"
            className={fieldClass}
            value={fromDate}
            onChange={(e) => onFromDateChange(e.target.value)}
            aria-describedby="appointment-date-help"
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-bold text-ink-2 min-w-[130px] flex-1 xl:flex-initial xl:w-36">
          Hasta
          <input
            type="date"
            className={fieldClass}
            value={toDate}
            onChange={(e) => onToDateChange(e.target.value)}
            aria-invalid={invalidRange}
            aria-describedby="appointment-date-help"
          />
        </label>

        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {statuses.map((s) => (
            <button
              key={s}
              type="button"
              className={`min-h-11 px-3 py-1.5 rounded-full text-xs font-extrabold capitalize transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === s
                  ? "bg-violet-600 text-white asha-press asha-press-violet"
                  : "bg-violet-100 text-ink-2 hover:bg-violet-200"
              }`}
              aria-pressed={statusFilter === s}
              onClick={() => onStatusChange(s)}
            >
              {s === "todas" ? "Todas" : reservationStatusLabel(s)}
            </button>
          ))}
        </div>

        <Btn size="sm" variant="secondary" onClick={onClearFilters} className="whitespace-nowrap xl:ml-auto">
          Limpiar filtros
        </Btn>
      </div>

      <p id="appointment-date-help" className="sr-only">
        Filtra por inicio de la cita. Ambas fechas incluyen el día completo.
      </p>

      {invalidRange && (
        <p role="alert" className="text-xs text-danger-ink font-bold mt-2">
          La fecha hasta debe ser igual o posterior a la fecha desde.
        </p>
      )}
    </div>
  );
}
