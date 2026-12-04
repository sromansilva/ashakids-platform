import { AlertCircle, CheckCircle2, Clock, FileText } from 'lucide-react';
import type { IncidentState } from '@/shared/domain/types/IncidentState';
import { formatIncidentState } from './IncidentThread';

export const IncidentStatusBadge = ({ estado }: { estado: IncidentState | string }) => {
    const st = (estado || '').toUpperCase();
    const resolved = ['RESUELTA', 'SOLUCIONADA', 'ATENDIDA'].includes(st);
    const active = ['EN ATENCIÓN', 'EN ATENCION', 'EN PROCESO', 'EN_PROCESO'].includes(st);
    const read = ['LEIDA', 'LEÍDA'].includes(st);
    const Icon = resolved ? CheckCircle2 : active ? Clock : read ? FileText : AlertCircle;
    const color = resolved
      ? 'bg-ok-soft text-ok-ink border-ok/25'
      : active
      ? 'bg-warn-soft text-warn-ink border-warn/25'
      : read
      ? 'bg-teal-100 text-teal-800 border-teal-200'
      : 'bg-violet-100 text-violet-800 border-violet-200';
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border ${color}`}>
        <Icon size={13} />
        {formatIncidentState(estado)}
      </span>
    );
  };

export const IncidentPriorityBadge = ({ prioridad, texto }: { prioridad?: number; texto?: string }) => {
    const p = prioridad || (texto === 'ALTA' ? 3 : texto === 'BAJA' ? 1 : 2);
    if (p >= 3) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-danger-soft text-danger-ink border border-danger/25">
          Alta
        </span>
      );
    }
    if (p === 1) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-surface-2 text-ink-2 border border-line">
          Baja
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-warn-soft text-warn-ink border border-warn/25">
        Media
      </span>
    );
  };

