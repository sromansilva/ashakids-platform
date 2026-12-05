import { useState } from 'react';
import { useRoleProfile } from '@/shared/application/hooks/useRoleProfile';
import { useRemote, useWrite } from '@/shared/application/hooks/useRemoteData';
import { agendaService } from '@/modules/clinica/infrastructure/clinicalService';
import type { Availability } from '@/modules/clinica/domain/clinical';
import { Btn } from './Btn';
import { RemoteFeedback } from './RemoteFeedback';
import { Clock3, Check } from 'lucide-react';
import './workspace.css';
const days = [
  { dia: 1, label: 'Lunes' },
  { dia: 2, label: 'Martes' },
  { dia: 3, label: 'Miércoles' },
  { dia: 4, label: 'Jueves' },
  { dia: 5, label: 'Viernes' },
  { dia: 6, label: 'Sábado' },
];
const hours = Array.from({ length: 10 }, (_, i) => i + 8);

function Form({ id, initial }: { id: number; initial: Availability }) {
  const [form, setForm] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const save = useWrite(() => agendaService.publish(id, { ...form, bloqueos: [] }), () => setDirty(false));
  const toggle = (dia: number, hora: number) => {
    setDirty(true);
    setForm(f => ({ ...f, turnos: f.turnos.some(t => t.dia === dia && t.hora === hora)
      ? f.turnos.filter(t => t.dia !== dia || t.hora !== hora) : [...f.turnos, { dia, hora }] }));
  };
  const replaceDay = (dia: number, selected: boolean) => {
    setDirty(true);
    setForm(f => ({ ...f, turnos: [...f.turnos.filter(t => t.dia !== dia), ...(selected ? hours.map(hora => ({ dia, hora })) : [])] }));
  };
  return <form className="availability-editor space-y-6 text-ink" onSubmit={e => { e.preventDefault(); void save.submit(undefined); }}>
    <header><h2 className="font-display font-semibold text-xl">Tu disponibilidad semanal</h2><p className="text-base text-ink-2 mt-2">Elige los horarios en los que puedes atender.</p><div className="availability-meta"><span><Clock3 size={16} aria-hidden="true"/>Horario de atención</span><span>{initial.duracion_minutos ?? 40} minutos por sesión</span><span>{form.turnos.length} turnos por semana</span></div></header>
    <fieldset disabled={save.isPending} className="space-y-4"><legend className="sr-only">Turnos semanales</legend>
      <div className="availability-week">{days.map(({ dia, label }) => { const count = form.turnos.filter(t => t.dia === dia).length; return <fieldset key={dia} className="availability-day"><legend className="sr-only">{label}</legend><div className="availability-day-heading"><div><h3>{label}</h3><p>{count ? `${count} turnos` : 'Sin atención'}</p></div><button type="button" className="availability-day-toggle" onClick={() => replaceDay(dia, count !== hours.length)}>{count === hours.length ? 'Desmarcar día' : 'Seleccionar día'}</button></div><div className="availability-slots">{hours.map(hora => { const checked = form.turnos.some(t => t.dia === dia && t.hora === hora); return <label key={hora} className={`availability-slot ${checked ? 'is-selected' : ''}`}><input type="checkbox" aria-label={`${label} ${String(hora).padStart(2,'0')}:00`} checked={checked} onChange={() => toggle(dia,hora)}/><span><Check size={14} aria-hidden="true"/>{String(hora).padStart(2,'0')}:00</span></label>; })}</div></fieldset>; })}</div>
      <section className="space-y-2" aria-label="Bloqueos de agenda"><h3 className="font-display font-semibold">Ausencias y bloqueos</h3>
        <p className="text-sm text-ink-2">Los bloqueos temporales aún no están disponibles ni se guardan en esta versión. Solo se publica tu horario semanal de lunes a sábado.</p>
      </section>
    </fieldset>
    <RemoteFeedback error={save.error} />
    {dirty && <p role="status" className="text-sm text-ink-2">Cambios pendientes de publicar.</p>}
    {save.isSuccess && !dirty && <p role="status" className="text-sm text-ok-ink">Disponibilidad publicada. Las familias ya pueden consultarla.</p>}
    <p className="text-sm text-ink-2">Las reservas confirmadas se conservan si cambias tu horario.</p>
    <Btn type="submit" disabled={save.isPending}>{save.isPending ? 'Publicando…' : 'Publicar disponibilidad'}</Btn>
  </form>;
}

export function AvailabilityEditor() {
  const profile = useRoleProfile();
  const data = profile.data;
  const id = data && 'perfil_terapeuta' in data ? data.perfil_terapeuta?.id_terapeuta : undefined;
  const query = useRemote(['availability', id], s => agendaService.availability(id!, s), !!id);
  return <><RemoteFeedback pending={profile.isPending || (!!id && query.isPending)} error={profile.error || query.error} retry={() => { void profile.refetch(); if (id) void query.refetch(); }} />
    {id && query.data && !query.error && <Form key={id} id={id} initial={query.data} />}
  </>;
}
