import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { Building2, CalendarDays, Check, FlaskConical, MapPin, Sparkles, Stethoscope, UserRound, Video, X } from 'lucide-react';
import { Btn } from './Btn';
import { RemoteFeedback } from './RemoteFeedback';
import { ApiError } from '@/core/api/client';
import './booking-dialog.css';
import { useFamilyPatients } from '@/modules/padre/application/useFamilyPatients';
import { useSelectedFamilyPatient } from '@/modules/padre/application/useSelectedFamilyPatient';
import { useRemote, useWrite } from '@/shared/application/hooks/useRemoteData';
import { agendaService, appointmentsService, patientsService, treatmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import { readAllPages } from '@/core/api/readAllPages';
import type { Appointment } from '@/modules/clinica/domain/clinical';
import { FamilyConsentManager } from './FamilyConsentManager';
const field = 'booking-field-input';
// La reserva inmediata solo se ofrece cuando el entorno está en modo prueba (no hay indicador para familias en la API).
const TEST_MODE_VISIBLE = (import.meta.env as Record<string, string | undefined>).VITE_SESSION_TEST_MODE === 'true';
const localDate = (date: string) => new Date(Date.parse(date) - 5 * 3600000).toISOString().slice(0, 10);
const clock = (date: string) => new Date(date).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', hour12: false });

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  const candidates = Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not(:disabled), select:not(:disabled), input:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'
    )
  );
  return candidates.filter(el => {
    if (el.closest('[hidden], [aria-hidden="true"]')) return false;
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  });
}

function trapTabKey(container: HTMLElement | null, e: React.KeyboardEvent) {
  if (e.key !== 'Tab') return;
  const nodes = getFocusableElements(container);
  if (nodes.length === 0) {
    e.preventDefault();
    return;
  }
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  const active = document.activeElement as HTMLElement | null;
  if (e.shiftKey) {
    if (active === first || !active || !nodes.includes(active)) {
      e.preventDefault();
      last.focus();
    }
  } else if (active === last || !active || !nodes.includes(active)) {
    e.preventDefault();
    first.focus();
  }
}

export function BookingDialog({
  close,
  appointment,
  patientId = 0,
  therapistId = 0,
  fixedTherapist = false,
}: {
  close: () => void;
  appointment?: Appointment;
  patientId?: number;
  therapistId?: number;
  fixedTherapist?: boolean;
}) {
  const family = useFamilyPatients();
  const { patient: activePatient } = useSelectedFamilyPatient();
  const resolvedPatientId = appointment?.id_paciente || patientId || activePatient?.id_paciente || family.children[0]?.id || 0;
  const [patient, setPatient] = useState(resolvedPatientId);
  const [therapist, setTherapist] = useState(appointment?.id_terapeuta ?? therapistId);
  const [treatment, setTreatment] = useState(appointment?.id_tratamiento ?? 0);
  const [day, setDay] = useState(appointment ? localDate(appointment.fecha_hora_inicio) : localDate(new Date().toISOString()));
  const [start, setStart] = useState('');
  const [mode, setMode] = useState<'VIRTUAL' | 'PRESENCIAL'>(appointment?.modalidad ?? 'PRESENCIAL');
  const [isImmediateDebug, setIsImmediateDebug] = useState(false);
  const [immediateSlot, setImmediateSlot] = useState<{ inicio: string; fin: string } | null>(null);
  const location = mode === 'PRESENCIAL' ? 'Jr. Ricardo Treneman 252, Chorrillos 15064' : 'La reunión será mediante Google Meet.';
  const [review, setReview] = useState(false);
  const [confirmedLabel, setConfirmedLabel] = useState('');
  const pendingLabel = useRef('');
  const navigate = useNavigate();
  const form = useRef<HTMLFormElement>(null);
  const confirmedSection = useRef<HTMLElement>(null);
  const confirmedHeading = useRef<HTMLHeadingElement>(null);
  const onlyChildId = family.children.length === 1 ? family.children[0].id : 0;
  useEffect(() => {
    if (!appointment && onlyChildId) setPatient(current => current || onlyChildId);
  }, [appointment, onlyChildId]);
  useEffect(() => {
    if (!appointment) {
      const target = patientId || activePatient?.id_paciente || family.children[0]?.id || 0;
      if (target && patient !== target) {
        setPatient(target);
      }
    }
  }, [appointment, patientId, activePatient?.id_paciente, family.children]);
  useEffect(() => {
    if (!appointment && therapistId && therapist !== therapistId) {
      setTherapist(therapistId);
    }
  }, [appointment, therapistId, therapist]);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    getFocusableElements(form.current)[0]?.focus();
    return () => previous?.focus();
  }, []);
  useEffect(() => {
    if (!confirmedLabel) return;
    confirmedHeading.current?.focus();
  }, [confirmedLabel]);
  const professionals = useRemote(['professionals'], s => readAllPages(o => agendaService.professionals({ limit: 100, offset: o }, s), s));
  useEffect(() => {
    if (!therapist && professionals.data && professionals.data.length > 0) {
      setTherapist(professionals.data[0].id_terapeuta);
    }
  }, [therapist, professionals.data]);
  const journey = useRemote(['journey', patient], s => patientsService.journey(patient, s), !!patient && !appointment);
  const plans = useRemote(['treatments', patient], s => readAllPages(o => treatmentsService.list(patient, { limit: 100, offset: o }, s), s), !!patient && !appointment);
  const slots = useRemote(['slots', therapist, day, patient], s => agendaService.slots(therapist, day, patient, s), !!patient && !!therapist && !!day);
  const type = appointment?.tipo_cita ?? (journey.data?.terapia_habilitada ? 'TERAPIA' : 'INTRODUCTORIA');
  const activePlans = plans.data?.filter(t => t.estado_tratamiento === 'ACTIVO') ?? [];
  const selectedPlan = treatment || activePlans[0]?.id_tratamiento;
  const selected = isImmediateDebug && immediateSlot
    ? { inicio: immediateSlot.inicio, fin: immediateSlot.fin, disponible: true, motivo: 'Ahora mismo (prueba)' }
    : slots.data?.find(s => s.inicio === start && s.disponible);
  const durationMinutes = slots.data?.[0] ? Math.round((Date.parse(slots.data[0].fin) - Date.parse(slots.data[0].inicio)) / 60000) : 40;
  const blocked = !isImmediateDebug && !appointment && (journey.isPending || !!journey.error || !!journey.data?.introduccion_pendiente ||
    (!!journey.data?.introduccion_atendida && !journey.data.terapia_habilitada));
  const ready = !!patient && !!therapist && !!selected && !blocked && (isImmediateDebug || (!slots.error && (type === 'INTRODUCTORIA' || activePlans.length === 0 || !!selectedPlan)));
  const noSlots = !review && !isImmediateDebug && !!therapist && !blocked && !slots.isPending && !slots.error && slots.data?.length === 0;
  const save = useWrite(() => {
    if (!selected) throw new Error('Vuelve a seleccionar un horario disponible.');
    const body = {
      fecha_hora_inicio: selected.inicio,
      fecha_hora_fin: selected.fin,
      modalidad: mode,
      localizacion: location,
      modo_prueba: isImmediateDebug ? true : undefined,
    };
    return appointment ? appointmentsService.reschedule(appointment.id_reserva, body) : appointmentsService.create({ ...body,
      id_paciente: patient, id_terapeuta: therapist, id_tratamiento: type === 'TERAPIA' ? (selectedPlan || null) : null, tipo_cita: type, modo_prueba: isImmediateDebug ? true : undefined });
  }, () => setConfirmedLabel(pendingLabel.current));
  const resetSave = save.reset;
  const isConflict409 = save.error instanceof ApiError && save.error.status === 409;
  const change = () => { resetSave(); setStart(''); setIsImmediateDebug(false); setImmediateSlot(null); setReview(false); };
  useEffect(() => {
    resetSave();
  }, [patient, therapist, day, start, mode, selectedPlan, isImmediateDebug, immediateSlot?.inicio, resetSave]);
  const isFixedTherapist = Boolean(fixedTherapist || appointment);
  const selectedChild = family.children.find(p => p.id === patient);
  const patientName = selectedChild
    ? `${selectedChild.name} ${selectedChild.surname}`
    : activePatient
    ? `${activePatient.nombres_paciente} ${activePatient.apellidos_paciente}`
    : appointment?.paciente_nombre || 'Sin seleccionar';
  const selectedProfessional = professionals.data?.find(p => p.id_terapeuta === therapist);
  const formattedDay = day ? day.split('-').reverse().join('/') : 'Elige una fecha';
  if (confirmedLabel) {
    return createPortal(<div className="booking-dialog-overlay">
      <section ref={confirmedSection} role="dialog" aria-modal="true" aria-labelledby="booking-confirmed-title" className="booking-dialog" onKeyDown={e => {
        if (e.key === 'Escape') close();
        trapTabKey(confirmedSection.current, e);
      }}>
        <div className="booking-dialog-body booking-review">
          <div className="booking-review-heading">
            <span className="booking-review-icon"><Check size={19} aria-hidden="true" /></span>
            <div role="status">
              <p className="booking-eyebrow">{appointment ? 'Cita reprogramada' : 'Cita confirmada'}</p>
              <h3 id="booking-confirmed-title" ref={confirmedHeading} tabIndex={-1}>{appointment ? 'Tu cita quedó para el' : 'Cita confirmada para el'} {confirmedLabel}</h3>
              <p>También la encontrarás en tu agenda y recibirás un aviso.</p>
            </div>
          </div>
        </div>
        <footer className="booking-dialog-footer"><p>Horario en Lima.</p><div>
          <Btn variant="secondary" onClick={close}>Cerrar</Btn>
          <Btn onClick={() => { close(); navigate('/padre/agenda'); }}>Ver mi agenda</Btn>
        </div></footer>
      </section>
    </div>, document.body);
  }
  return createPortal(<div className="booking-dialog-overlay">
    <form ref={form} role="dialog" aria-modal="true" aria-labelledby="booking-title" aria-describedby="booking-description" className="booking-dialog" onKeyDown={e => {
      if (e.key === 'Escape' && !save.isPending) close();
      trapTabKey(form.current, e);
    }} onSubmit={e => {
      e.preventDefault(); if (!ready) return; if (!review) { setReview(true); return; }
      pendingLabel.current = isImmediateDebug
        ? `Hoy a las ${clock(selected?.inicio || new Date().toISOString())} (modo prueba)`
        : `${formattedDay}${selected ? ` a las ${clock(selected.inicio)}` : ''}`;
      void save.submit(undefined);
    }}>
      <header className="booking-dialog-header">
        <div className="booking-dialog-heading">
          <span className="booking-dialog-icon"><CalendarDays size={19} aria-hidden="true" /></span>
          <div><p className="booking-eyebrow">Agenda familiar</p><h2 id="booking-title">{appointment ? 'Reprogramar cita' : 'Agendar cita'}</h2></div>
        </div>
        <button type="button" className="booking-close" disabled={save.isPending} onClick={close} aria-label="Cerrar"><X size={19} /></button>
        <p id="booking-description" className="booking-dialog-subtitle">{appointment ? 'Elige otro horario para esta atención.' : 'Elige un horario disponible y confirma los datos de la sesión.'}</p>
        <div className="booking-progress" aria-label={review ? 'Paso 2 de 2' : 'Paso 1 de 2'}>
          <span className="booking-progress-step is-complete"><span>1</span><span>Elige horario</span></span>
          <span className={`booking-progress-line ${review ? 'is-complete' : ''}`} aria-hidden="true" />
          <span className={`booking-progress-step ${review ? 'is-complete' : ''}`}><span>2</span><span>Confirma cita</span></span>
        </div>
      </header>
      <div className="booking-dialog-body">
        <fieldset disabled={save.isPending} className="booking-dialog-fieldset">
          {!review ? <>
            {!appointment && <div className="booking-patient-section">
              <RemoteFeedback pending={family.query.isPending} error={family.query.error} retry={() => void family.query.refetch()} />
              <label htmlFor="booking-patient" className="booking-field-label">Hijo o hija
                <input
                  id="booking-patient"
                  type="text"
                  readOnly
                  disabled
                  className={`${field} cursor-default font-extrabold text-ink bg-surface-2`}
                  value={patientName}
                  aria-label="Hijo o hija seleccionado"
                />
              </label>
              {family.query.isSuccess && family.children.length === 0 && <p className="booking-inline-hint">No hay perfiles infantiles asociados. Añade uno en “Gestionar familia” para agendar una cita.</p>}
              {!!patient && <>
                <RemoteFeedback pending={journey.isPending} error={journey.error || plans.error} retry={() => { void journey.refetch(); void plans.refetch(); }} />
                <div className={`booking-guidance ${blocked ? 'is-blocked' : ''}`} role={blocked ? 'alert' : 'status'}>
                  <span className="booking-guidance-icon"><Stethoscope size={17} aria-hidden="true" /></span>
                  <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
                    <span>{journey.isPending ? 'Estamos comprobando qué tipo de cita necesita este niño.' : journey.error ? 'No pudimos validar el proceso de este niño. Vuelve a intentarlo antes de agendar.' : journey.data?.introduccion_pendiente ? 'Este niño ya tiene una primera consulta pendiente. No puedes agendar otra cita hasta que se realice; puedes revisarla o reprogramarla en tu agenda.' : journey.data?.introduccion_atendida && !journey.data.terapia_habilitada ? 'El profesional debe guardar el plan antes de agendar una cita de terapia.' : type === 'INTRODUCTORIA' ? 'Primera consulta: un encuentro para conocer sus necesidades y definir los próximos pasos. No necesitas un plan previo.' : 'Cita de terapia: elige un profesional y un horario disponible.'}</span>
                    {journey.data?.introduccion_pendiente && (
                      <Btn type="button" variant="secondary" onClick={() => { close(); navigate('/padre/agenda'); }}>
                        Ir a mi agenda
                      </Btn>
                    )}
                  </div>
                </div>
                {type === 'TERAPIA' && (activePlans.length > 0 ? (
                  <label htmlFor="booking-plan" className="booking-field-label">Plan vigente<select id="booking-plan" required className={field} value={selectedPlan ?? ''} onChange={e => { setTreatment(Number(e.target.value)); setReview(false); }}>{activePlans.map(t => <option key={t.id_tratamiento} value={t.id_tratamiento}>{t.nombre_tratamiento}</option>)}</select></label>
                ) : (
                  <div className="booking-guidance"><span className="booking-guidance-icon"><Check size={16} aria-hidden="true" /></span><span><strong>Plan de trabajo:</strong> la sesión se registrará como seguimiento general.</span></div>
                ))}
              </>}
            </div>}
            <RemoteFeedback pending={professionals.isPending} error={professionals.error} retry={() => void professionals.refetch()} />
            <div className={`booking-selection-grid ${blocked ? 'opacity-60' : ''}`} aria-disabled={blocked}>
              <div className="booking-selection-controls">
                <label htmlFor="booking-therapist" className="booking-field-label">Profesional
                  {isFixedTherapist ? (
                    <input
                      id="booking-therapist"
                      type="text"
                      readOnly
                      disabled
                      className={`${field} cursor-default font-extrabold text-ink bg-surface-2`}
                      value={selectedProfessional ? `${selectedProfessional.nombres} ${selectedProfessional.apellidos}${selectedProfessional.especialidad ? ` · ${selectedProfessional.especialidad}` : ''}` : (appointment?.terapeuta_nombre || 'Cargando profesional...')}
                      aria-label="Profesional asignado"
                    />
                  ) : (
                    <select id="booking-therapist" required disabled={blocked} className={field} value={therapist || ''} onChange={e => { setTherapist(Number(e.target.value)); change(); }}>
                      <option value="">Selecciona un terapeuta</option>
                      {professionals.data?.map(p => <option key={p.id_terapeuta} value={p.id_terapeuta}>{p.nombres} {p.apellidos}{p.especialidad ? ` · ${p.especialidad}` : ''}</option>)}
                    </select>
                  )}
                </label>
                <label htmlFor="booking-day" className="booking-field-label">Día<input id="booking-day" required disabled={blocked} type="date" aria-label="Día" className={field} min={localDate(new Date().toISOString())} max={localDate(new Date(Date.now() + 90 * 86400000).toISOString())} value={day} onInput={e => { setDay(e.currentTarget.value); change(); }} onChange={e => { setDay(e.target.value); change(); }} /></label>
                {appointment ? (
                  <div className="booking-location" aria-live="polite">
                    <span className="booking-location-icon">{mode === 'PRESENCIAL' ? <Building2 size={17} aria-hidden="true" /> : <Video size={17} aria-hidden="true" />}</span>
                    <span><strong>Modalidad: {mode === 'PRESENCIAL' ? 'Presencial' : 'Virtual'}</strong><small>La modalidad y el lugar se conservarán al reprogramar.</small></span>
                  </div>
                ) : (
                  <fieldset className="booking-mode-picker" role="radiogroup" aria-label="Modalidad" disabled={blocked}><legend>Modalidad</legend>
                    <label className={`booking-mode-option ${mode === 'PRESENCIAL' ? 'is-selected' : ''}`}><input type="radio" name="booking-mode" value="PRESENCIAL" checked={mode === 'PRESENCIAL'} onChange={() => setMode('PRESENCIAL')} /><span className="booking-mode-icon"><Building2 size={17} aria-hidden="true" /></span><span><strong>Presencial</strong><small>En el centro</small></span>{mode === 'PRESENCIAL' && <Check size={16} className="booking-mode-check" aria-hidden="true" />}</label>
                    <label className={`booking-mode-option ${mode === 'VIRTUAL' ? 'is-selected' : ''}`}><input type="radio" name="booking-mode" value="VIRTUAL" checked={mode === 'VIRTUAL'} onChange={() => setMode('VIRTUAL')} /><span className="booking-mode-icon"><Video size={17} aria-hidden="true" /></span><span><strong>Virtual</strong><small>Por Google Meet</small></span>{mode === 'VIRTUAL' && <Check size={16} className="booking-mode-check" aria-hidden="true" />}</label>
                  </fieldset>
                )}
                <div className="booking-location" aria-live="polite"><span className="booking-location-icon">{mode === 'PRESENCIAL' ? <MapPin size={17} aria-hidden="true" /> : <Video size={17} aria-hidden="true" />}</span><span><strong>{mode === 'PRESENCIAL' ? 'Lugar de atención' : 'Conexión virtual'}</strong><small>{location}</small></span></div>
              </div>
              <div className="booking-schedule">
                <div className="booking-schedule-heading"><div><h3>Elige un horario</h3><p>Horario en Lima · {durationMinutes} minutos</p></div>{selected && !blocked && <span className="booking-selected-badge"><Check size={13} aria-hidden="true" /> Seleccionado</span>}</div>
                {blocked && (
                  <p className="booking-inline-hint" role="status">
                    {journey.data?.introduccion_pendiente
                      ? 'La selección de horarios está deshabilitada porque ya existe una primera consulta pendiente para este niño.'
                      : 'La selección de horarios está deshabilitada hasta validar el estado del niño.'}
                  </p>
                )}
                {!!therapist && <>
                  <RemoteFeedback pending={slots.isPending} error={slots.error} retry={() => void slots.refetch()} />
                  {!slots.isPending && !slots.error && slots.data?.length === 0 && <div className="booking-no-slots"><CalendarDays size={22} aria-hidden="true" /><strong>No hay horarios para este día</strong><span>Prueba con otra fecha para ver más opciones.</span></div>}
                  <div className="booking-slots" role="group" aria-label={`Horarios disponibles para el ${formattedDay}`}>
                    {!slots.error && slots.data?.map(s => <button type="button" key={s.inicio} disabled={!s.disponible || blocked} aria-pressed={!blocked && !isImmediateDebug && start === s.inicio} title={blocked ? 'Reserva bloqueada por estado del proceso' : !s.disponible ? (s.motivo ?? 'Horario ocupado') : undefined} aria-label={`${clock(s.inicio)} · ${blocked ? 'No disponible: reserva bloqueada' : s.disponible ? 'Disponible' : `Ocupado: ${s.motivo ?? 'no disponible'}`}`} onClick={() => { setStart(s.inicio); setIsImmediateDebug(false); setImmediateSlot(null); }} className={`booking-slot ${!blocked && !isImmediateDebug && start === s.inicio ? 'is-selected' : ''}`}><span className="booking-slot-time">{clock(s.inicio)}</span><span className="booking-slot-state">{s.disponible ? 'Disponible' : 'Ocupado'}</span></button>)}
                  </div>
                </>}
                {!therapist && <div className="booking-no-slots"><Stethoscope size={22} aria-hidden="true" /><strong>Selecciona un profesional</strong><span>Mostraremos aquí los turnos disponibles.</span></div>}

                {TEST_MODE_VISIBLE && !appointment && <div className="booking-debug-immediate-section">
                  <div className="booking-debug-divider">
                    <span>o cita de prueba</span>
                  </div>
                  <button
                    type="button"
                    aria-pressed={isImmediateDebug}
                    onClick={() => {
                      const targetTherapist = therapist || professionals.data?.[0]?.id_terapeuta;
                      if (targetTherapist && !therapist) {
                        setTherapist(targetTherapist);
                      }
                      const now = new Date();
                      const startIso = now.toISOString();
                      const endIso = new Date(now.getTime() + 40 * 60000).toISOString();
                      setStart(startIso);
                      setImmediateSlot({ inicio: startIso, fin: endIso });
                      setIsImmediateDebug(true);
                    }}
                    className={`booking-debug-slot-btn ${isImmediateDebug ? 'is-selected' : ''}`}
                  >
                    <div className="booking-debug-slot-info">
                      <div className="booking-debug-badge">
                        <FlaskConical size={12} aria-hidden="true" />
                        <span>Cita inmediata de prueba</span>
                      </div>
                      <span className="booking-debug-title">Agendar ahora (prueba)</span>
                      <span className="booking-debug-desc">
                        Agenda una cita para este momento ({clock(new Date().toISOString())}) para probar la atención en vivo.
                      </span>
                    </div>
                    {isImmediateDebug && <span className="booking-selected-badge"><Check size={13} aria-hidden="true" /> Seleccionado</span>}
                  </button>
                </div>}
              </div>
            </div>
          </> : <section aria-label="Resumen de la cita" className="booking-review">
            <div className="booking-review-heading"><span className="booking-review-icon"><Check size={19} aria-hidden="true" /></span><div><p className="booking-eyebrow">Todo listo</p><h3>Revisa tu cita</h3><p>Comprueba los datos antes de confirmar la cita.</p></div></div>
            <div className="booking-review-grid">
              <div className="booking-review-card"><span className="booking-review-card-icon"><UserRound size={17} aria-hidden="true" /></span><div><small>Hijo o hija</small><strong>{patientName}</strong></div></div>
              <div className="booking-review-card"><span className="booking-review-card-icon"><Sparkles size={17} aria-hidden="true" /></span><div><small>Tipo de cita</small><strong>{type === 'INTRODUCTORIA' ? 'Primera consulta' : 'Sesión de terapia'}</strong></div></div>
              <div className="booking-review-card"><span className="booking-review-card-icon"><Stethoscope size={17} aria-hidden="true" /></span><div><small>Profesional</small><strong>{selectedProfessional ? `${selectedProfessional.nombres} ${selectedProfessional.apellidos}` : 'Sin seleccionar'}</strong></div></div>
              <div className="booking-review-card"><span className="booking-review-card-icon"><CalendarDays size={17} aria-hidden="true" /></span><div><small>Fecha y hora</small><strong>{isImmediateDebug ? `Hoy · Ahora mismo (${selected ? `${clock(selected.inicio)}–${clock(selected.fin)}` : ''}) (prueba)` : `${formattedDay}${selected && ` · ${clock(selected.inicio)}–${clock(selected.fin)}`}`}</strong></div></div>
              <div className="booking-review-card"><span className="booking-review-card-icon">{mode === 'PRESENCIAL' ? <Building2 size={17} aria-hidden="true" /> : <Video size={17} aria-hidden="true" />}</span><div><small>{mode === 'PRESENCIAL' ? 'Atención presencial' : 'Atención virtual'}</small><strong>{location}</strong></div></div>
            </div>
            <p className="booking-review-note">La cita quedará confirmada al guardar. El sistema volverá a comprobar que el horario siga disponible.</p>
            {!appointment && type === 'INTRODUCTORIA' && patient > 0 && (
              <aside className="mt-4 space-y-2 rounded-3xl border-2 border-line bg-surface p-4" aria-label="Permiso opcional de voz">
                <div>
                  <h4 className="text-sm font-extrabold text-ink">Permiso de voz (opcional)</h4>
                  <p className="mt-1 text-xs leading-relaxed text-ink-2">
                    Puedes autorizar una prueba breve de voz durante la sesión. Es opcional y no afecta la cita; sin autorización, la prueba de voz permanecerá desactivada. Puedes cambiar esta decisión cuando quieras desde Privacidad y consentimientos.
                  </p>
                </div>
                <FamilyConsentManager patientId={patient} patientName={patientName} />
              </aside>
            )}
          </section>}
        </fieldset>
      </div>
      <footer className="booking-dialog-footer">{save.error ? <div className="booking-footer-alert"><RemoteFeedback error={save.error} /></div> : null}<p id={noSlots || isConflict409 ? 'booking-footer-status' : undefined} role={noSlots || isConflict409 ? 'status' : undefined} aria-live={noSlots || isConflict409 ? 'polite' : undefined} className={noSlots || isConflict409 ? 'booking-footer-status-warn' : undefined}>{isConflict409 ? 'Este horario ya se ocupó. Edita tu selección y elige otro horario para continuar.' : review ? 'La cita se confirmará con los datos que aparecen arriba.' : journey.data?.introduccion_pendiente && !isImmediateDebug && !appointment ? 'Reserva bloqueada: ya existe una primera consulta pendiente en tu agenda.' : blocked ? 'Completa o valida el estado del niño para poder continuar.' : noSlots ? 'No hay horarios disponibles para esta fecha. Elige otra fecha para continuar.' : 'Podrás revisar los datos antes de confirmar.'}</p><div className="booking-dialog-footer-actions"><Btn variant="secondary" disabled={save.isPending} onClick={() => { if (review) { save.reset(); setReview(false); } else { close(); } }}>{review ? 'Editar selección' : 'Cancelar'}</Btn><Btn type="submit" disabled={save.isPending || !ready || isConflict409} aria-describedby={noSlots || isConflict409 ? 'booking-footer-status' : undefined}>{save.isPending ? 'Confirmando…' : review ? 'Confirmar cita' : 'Revisar cita'}</Btn></div></footer>
    </form>
  </div>, document.body);
}
