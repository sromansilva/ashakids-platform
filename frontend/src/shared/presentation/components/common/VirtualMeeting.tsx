import { useEffect, useRef, useState } from 'react';
import { useWrite } from '@/shared/application/hooks/useRemoteData';
import { appointmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import type { AppointmentWithMeetState } from '@/modules/clinica/infrastructure/clinicalService';
import { Btn } from './Btn';
import { RemoteFeedback } from './RemoteFeedback';

/** Cada cuánto la familia vuelve a consultar si el terapeuta ya inició la reunión. */
export const FAMILY_MEETING_REFRESH_MS = 15_000;

function limaTime(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Lima' });
}

function FamilyMeeting({ appointment, expired, onRefresh }: { appointment: AppointmentWithMeetState; expired: boolean; onRefresh?: () => void }) {
  const finished = expired || appointment.estado_sesion === 'FINALIZADA' || appointment.estado_reserva === 'COMPLETADA';
  const live = !finished && appointment.estado_sesion === 'EN_CURSO';
  const waiting = !live && !finished;
  const joinUrl = live && isMeetingUrl(appointment.meet_url) ? appointment.meet_url! : '';

  // El padre se vuelve a pintar cada segundo con una función nueva: si fuera dependencia,
  // el temporizador se reiniciaría siempre y nunca llegaría a dispararse.
  const latestRefresh = useRef(onRefresh);
  latestRefresh.current = onRefresh;
  useEffect(() => {
    if (!waiting && !(live && !joinUrl)) return;
    const timer = window.setInterval(() => latestRefresh.current?.(), FAMILY_MEETING_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [waiting, live, joinUrl]);

  const time = limaTime(appointment.fecha_hora_inicio);
  return <section className="space-y-2.5 text-sm text-ink-2">
    {finished && <p role="status" className="font-semibold text-ink-2">Esta reunión ya terminó.</p>}
    {waiting && <div role="status" className="rounded-3xl border-2 border-violet-200 bg-surface-2 p-4">
      <p className="text-base font-extrabold text-ink">Tu terapeuta aún no inicia la reunión.</p>
      <p className="mt-1">Podrás entrar cuando la inicie{time ? ` (hora programada ${time}) · Hora de Lima` : ''}. Esta pantalla se actualiza sola.</p>
    </div>}
    {live && joinUrl && <a
      aria-label="Entrar a la reunión"
      className="flex w-full min-h-12 items-center justify-center rounded-2xl bg-teal-500 px-6 py-3.5 text-base font-extrabold text-white asha-press asha-press-teal hover:bg-teal-600 sm:w-auto"
      href={joinUrl}
      target="_blank"
      rel="noopener noreferrer"
    >
      Entrar a la reunión
    </a>}
    {live && !joinUrl && <p role="status" className="rounded-2xl border border-warn/30 bg-warn-soft p-4 font-bold text-warn-ink">
      La reunión ya comenzó, pero aún falta el enlace. Cuando el terapeuta lo agregue, el botón para entrar aparecerá aquí. Si demora, escríbele por Mensajes.
    </p>}
  </section>;
}

export function VirtualMeeting({
  appointment,
  professional,
  onRefresh,
  showOpenLink = true,
}: {
  appointment: AppointmentWithMeetState;
  professional: boolean;
  onRefresh?: () => void;
  showOpenLink?: boolean;
}) {
  const endMs = Date.parse(appointment.fecha_hora_fin);
  const [expiredByTime, setExpiredByTime] = useState(() => Number.isFinite(endMs) && Date.now() >= endMs);
  useEffect(() => {
    const initialExpired = Number.isFinite(endMs) && Date.now() >= endMs;
    setExpiredByTime(prev => (prev === initialExpired ? prev : initialExpired));
    if (initialExpired || !Number.isFinite(endMs)) return;

    let timer: number | undefined;
    const schedule = () => {
      const remaining = endMs - Date.now();
      if (remaining <= 0) {
        setExpiredByTime(prev => (prev ? prev : true));
        return;
      }
      timer = window.setTimeout(schedule, Math.min(remaining, 2_147_483_647));
    };
    schedule();
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [endMs]);
  const expired = expiredByTime && appointment.estado_sesion !== 'EN_CURSO';
  const [reconciledUrl, setReconciledUrl] = useState('');
  const [savedUrlOverride, setSavedUrlOverride] = useState<string | null | undefined>(undefined);
  const savedUrl = savedUrlOverride === undefined
    ? isMeetingUrl(appointment.meet_url) ? appointment.meet_url! : reconciledUrl
    : typeof savedUrlOverride === 'string' && isMeetingUrl(savedUrlOverride) ? savedUrlOverride : '';
  const [meetState, setMeetState] = useState(appointment.meet_estado);
  const [reconcileError, setReconcileError] = useState<string | null>(null);
  const [reconcilePending, setReconcilePending] = useState(false);
  const reconcileInFlight = useRef(false);
  const [editing, setEditing] = useState(false);
  const [url, setUrl] = useState(savedUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const requestedUrl = useRef<string | null>(null);
  const save = useWrite(() => appointmentsService.meeting(appointment.id_reserva, requestedUrl.current), () => {
    setSavedUrlOverride(requestedUrl.current);
    setReconciledUrl('');
    setEditing(false);
  });
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;
  useEffect(() => {
    setMeetState(appointment.meet_estado);
  }, [appointment.meet_estado]);
  useEffect(() => {
    setReconciledUrl('');
    setSavedUrlOverride(undefined);
    setMeetState(appointment.meet_estado);
  }, [appointment.id_reserva]);
  useEffect(() => {
    if (savedUrlOverride !== undefined && savedUrlOverride === (appointment.meet_url ?? null)) {
      setSavedUrlOverride(undefined);
    }
  }, [appointment.id_reserva, appointment.meet_url, savedUrlOverride]);
  const reconcile = async (soloConsultar = false) => {
    if (!professional || appointment.puede_reconciliar_meet !== true || reconcileInFlight.current) return;
    reconcileInFlight.current = true;
    if (!soloConsultar) {
      setReconcilePending(true);
      setReconcileError(null);
    }
    try {
      const result = await appointmentsService.reconcileMeet(appointment.id_reserva, soloConsultar);
      setMeetState(result.meet_estado);
      if (typeof result.meet_url === 'string' && isMeetingUrl(result.meet_url)) setReconciledUrl(result.meet_url);
      refreshRef.current?.();
    } catch {
      if (!soloConsultar) setReconcileError('No se pudo actualizar el estado de Google Meet. Inténtalo de nuevo.');
    } finally {
      reconcileInFlight.current = false;
      if (!soloConsultar) setReconcilePending(false);
    }
  };
  const reconcileRef = useRef(reconcile);
  reconcileRef.current = reconcile;
  useEffect(() => {
    if (!professional || expired || appointment.puede_reconciliar_meet !== true || meetState !== 'GENERANDO') return;
    const timer = window.setInterval(() => { void reconcileRef.current(true); }, FAMILY_MEETING_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [professional, expired, appointment.id_reserva, appointment.puede_reconciliar_meet, meetState]);
  if (appointment.modalidad !== 'VIRTUAL' || appointment.estado_reserva === 'CANCELADA') return null;
  if (!professional) return <FamilyMeeting appointment={appointment} expired={expired} onRefresh={onRefresh} />;
  if (expired || appointment.estado_reserva !== 'CONFIRMADA' || appointment.estado_sesion === 'FINALIZADA') return null;
  const canEdit = appointment.puede_editar !== false;
  const automaticConfigured = appointment.meet_automatico_configurado;
  const canReconcileMeet = appointment.puede_reconciliar_meet === true && meetState !== 'GENERANDO';

  return <section className="space-y-4 text-sm text-ink-2">
    <h3 className="font-display font-semibold text-ink">Reunión virtual (Google Meet)</h3>
    {savedUrl ? <>
      {showOpenLink && <a
        aria-label="Abrir reunión de Google Meet"
        className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl bg-teal-500 px-5 py-2.5 text-sm font-bold text-white no-underline asha-press asha-press-teal hover:bg-teal-600 hover:no-underline"
        href={savedUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        Abrir reunión (Google Meet)
      </a>}
      <p>{appointment.meet_origen === 'AUTOMATICA' ? 'La reunión de Google Meet está lista.' : 'El enlace de Google Meet está guardado.'}</p>
    </> : <div className="space-y-2">
      {meetState === 'GENERANDO' ? <p role="status" className="font-semibold text-ink-2">
        Google Meet se está generando. Este estado se actualizará automáticamente.
      </p> : meetState === 'FALLIDO' ? <p role="status" className="font-semibold text-ink-2">
        No se pudo generar la reunión automática. Puedes volver a intentarlo o usar un enlace manual.
      </p> : meetState === 'NO_DISPONIBLE' && automaticConfigured === true ? <p role="status" className="font-semibold text-ink-2">
        No hay un enlace automático de Meet disponible para esta cita todavía.
      </p> : meetState === 'LISTO' ? <p role="status" className="font-semibold text-ink-2">
        Google indica que Meet está listo. Sincroniza el enlace con AshaKids para abrirlo aquí.
      </p> : automaticConfigured === true ? <p role="status" className="font-semibold text-ink-2">
        No hay un enlace automático de Meet disponible para esta cita todavía.
      </p> : automaticConfigured === false ? <p role="status" className="font-semibold text-ink-2">
        La integración automática de Google Meet no está configurada para este entorno.
      </p> : <p role="status" className="font-semibold text-ink-2">
        Esta cita todavía no tiene un enlace de Meet disponible.
      </p>}
      {canEdit && <p className="text-xs text-ink-2">
        {automaticConfigured === true
          ? 'Si te proporcionaron un enlace de sala por otro medio, puedes agregarlo manualmente como alternativa.'
          : 'Si te proporcionaron un enlace de sala, puedes agregarlo manualmente.'}
      </p>}
    </div>}
    <p>
      {appointment.estado_sesion === 'EN_CURSO'
        ? savedUrl
          ? 'La sesión está en curso. La familia ya puede entrar desde su agenda.'
          : 'La sesión ya inició. La familia podrá entrar cuando haya un enlace disponible.'
        : 'La familia verá el botón para entrar cuando inicies la sesión.'}
    </p>
    {reconcileError && <p role="alert" className="font-semibold text-danger-ink">{reconcileError}</p>}
    {!editing && (canEdit || canReconcileMeet) && <div className="flex flex-wrap items-center gap-2">
      {!savedUrl && canReconcileMeet && <Btn onClick={() => { void reconcile(false); }} disabled={reconcilePending} aria-label={meetState === 'FALLIDO' ? 'Reintentar Meet automático' : meetState === 'LISTO' ? 'Sincronizar enlace de Meet' : 'Actualizar estado de Meet'}>
        {reconcilePending ? 'Actualizando…' : meetState === 'FALLIDO' ? 'Reintentar Meet' : meetState === 'LISTO' ? 'Sincronizar enlace' : 'Solicitar Meet automático'}
      </Btn>}
      {canEdit && <Btn
        variant={(savedUrl && appointment.meet_origen === 'AUTOMATICA') || (!savedUrl && automaticConfigured === true) ? 'ghost' : 'outline'}
        onClick={() => { setUrl(savedUrl); setEditing(true); }}
      >
        {savedUrl
          ? appointment.meet_origen === 'AUTOMATICA' ? 'Usar otro enlace' : 'Cambiar enlace'
          : 'Agregar enlace manual'}
      </Btn>}
    </div>}
    {editing && canEdit && <form className="space-y-3" onSubmit={event => {
      event.preventDefault();
      const value = url.trim();
      if (value && !isMeetingUrl(value)) {
        setUrlError('Usa el enlace de una sala, por ejemplo https://meet.google.com/abc-defg-hij.');
        return;
      }
      setUrlError(null);
      requestedUrl.current = value || null;
      void save.submit(undefined);
    }}>
      <label className="block font-bold text-ink">Enlace de Google Meet
        <input type="url" maxLength={2048} placeholder="https://meet.google.com/abc-defg-hij" className="block mt-2 w-full p-3 border-2 rounded-2xl border-line bg-surface text-ink" value={url} onChange={event => { setUrl(event.target.value); setUrlError(null); }}/>
      </label>
      <p className="text-xs text-ink-2">Pega el enlace de la sala de Google Meet, incluido su código.</p>
      {urlError && <p role="alert" className="text-xs font-bold text-danger-ink">{urlError}</p>}
      <RemoteFeedback error={save.error}/>
      <div className="flex gap-3 flex-wrap">
        <Btn type="submit" disabled={save.isPending}>Guardar enlace</Btn>
        <Btn variant="ghost" disabled={save.isPending} onClick={() => { setEditing(false); setUrl(savedUrl); setUrlError(null); }}>Cancelar</Btn>
      </div>
    </form>}
  </section>;
}

export function isMeetingUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && parsed.hostname.toLowerCase() === 'meet.google.com' &&
      !parsed.port && !parsed.username && !parsed.password &&
      /^\/[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}\/?$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}
