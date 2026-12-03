import { useState, useRef, useEffect } from 'react';
import { Calendar, X, ChevronDown, Check } from 'lucide-react';
import { Btn } from './Btn';

export interface IncidentDateRangeFilterProps {
  startDate: string;
  endDate: string;
  onChange: (start: string, end: string) => void;
  className?: string;
}

function toLocalISODate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(iso: string): string {
  if (!iso) return '';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0].slice(-2)}`;
}

export function IncidentDateRangeFilter({
  startDate,
  endDate,
  onChange,
  className = '',
}: IncidentDateRangeFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [tempStart, setTempStart] = useState(startDate);
  const [tempEnd, setTempEnd] = useState(endDate);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTempStart(startDate);
    setTempEnd(endDate);
  }, [startDate, endDate]);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const hasFilter = Boolean(startDate || endDate);

  const handleApply = () => {
    onChange(tempStart, tempEnd);
    setIsOpen(false);
  };

  const handleClear = () => {
    setTempStart('');
    setTempEnd('');
    onChange('', '');
    setIsOpen(false);
  };

  const applyPreset = (daysBack: number) => {
    const today = new Date();
    const endStr = toLocalISODate(today);
    if (daysBack === 0) {
      setTempStart(endStr);
      setTempEnd(endStr);
      onChange(endStr, endStr);
    } else {
      const past = new Date();
      past.setDate(today.getDate() - daysBack);
      const startStr = toLocalISODate(past);
      setTempStart(startStr);
      setTempEnd(endStr);
      onChange(startStr, endStr);
    }
    setIsOpen(false);
  };

  const applyThisMonth = () => {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const startStr = toLocalISODate(firstDay);
    const endStr = toLocalISODate(today);
    setTempStart(startStr);
    setTempEnd(endStr);
    onChange(startStr, endStr);
    setIsOpen(false);
  };

  const getButtonLabel = () => {
    if (startDate && endDate) {
      if (startDate === endDate) return formatDisplayDate(startDate);
      return `${formatDisplayDate(startDate)} - ${formatDisplayDate(endDate)}`;
    }
    if (startDate) return `Desde ${formatDisplayDate(startDate)}`;
    if (endDate) return `Hasta ${formatDisplayDate(endDate)}`;
    return 'Filtrar por fecha';
  };

  return (
    <div className={`relative inline-block text-left ${className}`} ref={popoverRef}>
      {/* Trigger Button */}
      <div className="inline-flex items-center rounded-2xl transition-all">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`inline-flex min-h-11 items-center gap-2 px-3.5 py-2 rounded-2xl border-2 text-xs font-bold transition-all cursor-pointer ${
            hasFilter
              ? 'bg-violet-100 border-violet-300 text-violet-600'
              : 'bg-surface border-line text-ink-2 hover:text-violet-600 hover:bg-surface-2'
          }`}
          aria-expanded={isOpen}
          aria-label="Abrir filtro de calendario por fecha"
        >
          <Calendar size={15} className={hasFilter ? 'text-violet-600' : 'text-ink-3'} />
          <span className="whitespace-nowrap">{getButtonLabel()}</span>
          <ChevronDown
            size={13}
            className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {hasFilter && (
          <button
            type="button"
            onClick={handleClear}
            title="Quitar filtro de fecha"
            className="min-h-11 p-2 -ml-1 text-violet-600 hover:text-violet-800 hover:bg-violet-200 rounded-r-2xl transition cursor-pointer"
            aria-label="Limpiar filtro de fecha"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Popover Dropdown */}
      {isOpen && (
        <div className="asha-card absolute right-0 sm:right-auto sm:left-0 mt-2 z-50 w-72 sm:w-80 p-4">
          <div className="flex items-center justify-between pb-3 border-b border-line mb-3">
            <div className="flex items-center gap-2">
              <Calendar size={15} className="text-violet-600" />
              <h4 className="font-display text-xs font-semibold text-ink">
                Rango de fechas
              </h4>
            </div>
            <button
              type="button"
              aria-label="Cerrar"
              onClick={() => setIsOpen(false)}
              className="min-h-11 min-w-11 flex items-center justify-center text-ink-4 hover:text-ink p-1 rounded-xl transition cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>

          {/* Quick Presets */}
          <div className="mb-4">
            <p className="text-[11px] font-bold text-ink-3 mb-2">Accesos rápidos:</p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset(0)}
                className="min-h-11 px-2.5 py-1.5 text-xs font-bold rounded-2xl bg-surface-2 hover:bg-violet-100 text-ink-2 hover:text-violet-600 transition text-left cursor-pointer"
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() => applyPreset(7)}
                className="min-h-11 px-2.5 py-1.5 text-xs font-bold rounded-2xl bg-surface-2 hover:bg-violet-100 text-ink-2 hover:text-violet-600 transition text-left cursor-pointer"
              >
                Últimos 7 días
              </button>
              <button
                type="button"
                onClick={() => applyPreset(30)}
                className="min-h-11 px-2.5 py-1.5 text-xs font-bold rounded-2xl bg-surface-2 hover:bg-violet-100 text-ink-2 hover:text-violet-600 transition text-left cursor-pointer"
              >
                Últimos 30 días
              </button>
              <button
                type="button"
                onClick={applyThisMonth}
                className="min-h-11 px-2.5 py-1.5 text-xs font-bold rounded-2xl bg-surface-2 hover:bg-violet-100 text-ink-2 hover:text-violet-600 transition text-left cursor-pointer"
              >
                Este mes
              </button>
            </div>
          </div>

          {/* Custom Date Pickers */}
          <div className="space-y-2.5 mb-4">
            <div>
              <label className="block text-[11px] font-bold text-ink-2 mb-1">Desde:</label>
              <input
                type="date"
                value={tempStart}
                max={tempEnd || undefined}
                onChange={(e) => setTempStart(e.target.value)}
                className="w-full min-h-11 px-3 py-2 text-xs font-semibold bg-surface-2 border-2 border-line rounded-2xl text-ink focus:outline-hidden focus:border-violet-600 cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-ink-2 mb-1">Hasta:</label>
              <input
                type="date"
                value={tempEnd}
                min={tempStart || undefined}
                onChange={(e) => setTempEnd(e.target.value)}
                className="w-full min-h-11 px-3 py-2 text-xs font-semibold bg-surface-2 border-2 border-line rounded-2xl text-ink focus:outline-hidden focus:border-violet-600 cursor-pointer"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={handleClear}
              className="min-h-11 px-3 py-1.5 text-xs font-bold text-ink-2 hover:text-danger-ink hover:bg-danger-soft rounded-2xl transition cursor-pointer"
            >
              Limpiar
            </button>
            <Btn
              variant="primary"
              size="sm"
              onClick={handleApply}
              className="text-xs"
            >
              <Check size={14} /> Aplicar
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}

