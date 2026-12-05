import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ArrowRight, X } from 'lucide-react';
import { useSelectedFamilyPatient } from '@/modules/padre/application/useSelectedFamilyPatient';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { clinicaService, appointmentsService, patientsService } from '@/modules/clinica/infrastructure/clinicalService';
import { readAllPages } from '@/core/api/readAllPages';
import { BookingDialog } from '@/shared/presentation/components/common/BookingDialog';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';

export function FamilyOnboarding() {
  const navigate = useNavigate();
  const { patients, children, patient } = useSelectedFamilyPatient();
  const [showBooking, setShowBooking] = useState(false);
  const [dismissedLocally, setDismissedLocally] = useState<Record<number, boolean>>({});

  // Cálculo síncrono de descarte / cierre en render para deshabilitar queries desde el primer frame
  const isDismissed = useMemo(() => {
    if (!patient?.id_paciente) return false;
    if (dismissedLocally[patient.id_paciente]) return true;
    try {
      return localStorage.getItem(`ashakids:onboarding-dismissed:${patient.id_paciente}`) === 'true';
    } catch {
      return false;
    }
  }, [patient?.id_paciente, dismissedLocally]);

  const hasChildren = children.length > 0;
  const step1Complete = hasChildren;

  // La primera cita se consulta siempre que haya un hijo: no depende del permiso de voz
  const appointmentsEnabled = Boolean(patient?.id_paciente && !isDismissed && step1Complete);
  const appointmentsQuery = useRemote(
    ['family-onboarding-appointments', patient?.id_paciente],
    (signal) => readAllPages((offset) => appointmentsService.list({ limit: 100, offset }, signal), signal),
    appointmentsEnabled,
  );

  // El permiso de voz es opcional e independiente de la cita
  const consentEnabled = Boolean(patient?.id_paciente && !isDismissed && step1Complete);
  const journeyQuery = useRemote(
    ['journey', patient?.id_paciente],
    (signal) => patientsService.journey(patient!.id_paciente, signal),
    appointmentsEnabled,
  );
  const consentQuery = useRemote(
    ['family-consent', patient?.id_paciente],
    (signal) => clinicaService.getConsent(patient!.id_paciente, signal),
    consentEnabled,
  );
  const consentFailed = Boolean(consentQuery.error);
  const consentLoading = consentEnabled && consentQuery.isPending && !consentFailed;
  const voiceDecided = Boolean(consentQuery.data && consentQuery.data.estado !== 'NO_SOLICITADO');
  const voiceGranted = Boolean(consentQuery.data?.consentido);
  const step3Complete = step1Complete && voiceDecided;

  const handleDismiss = () => {
    if (patient?.id_paciente) {
      try {
        localStorage.setItem(`ashakids:onboarding-dismissed:${patient.id_paciente}`, 'true');
      } catch {
        // En caso de modo incógnito o storage restringido
      }
      setDismissedLocally((prev) => ({ ...prev, [patient.id_paciente]: true }));
    }
  };

  const appointmentsFailed = Boolean(appointmentsQuery.error && journeyQuery.error);
  const appointmentsLoading = appointmentsEnabled && (appointmentsQuery.isPending || journeyQuery.isPending) && !appointmentsFailed;
  const introAppointments = (appointmentsQuery.data ?? []).filter(
    (a) =>
      a.id_paciente === patient?.id_paciente &&
      a.tipo_cita === 'INTRODUCTORIA' &&
      a.estado_reserva !== 'CANCELADA',
  );
  // pendiente: sin cita; programada: agendada; atendida: ya realizada (en citas o en recorrido clínico)
  const introStatus: 'pendiente' | 'programada' | 'atendida' =
    introAppointments.some((a) => a.estado_reserva === 'COMPLETADA') ||
    Boolean(journeyQuery.data?.introduccion_atendida) ||
    Boolean(journeyQuery.data?.terapia_habilitada)
      ? 'atendida'
      : introAppointments.length > 0 || Boolean(journeyQuery.data?.introduccion_pendiente)
        ? 'programada'
        : 'pendiente';
  const step2Complete = step1Complete && introStatus !== 'pendiente';

  const completedCount = (step1Complete ? 1 : 0) + (step2Complete ? 1 : 0) + (step3Complete ? 1 : 0);
  const allComplete = step1Complete && step2Complete;

  // Si no hay datos de pacientes aún, hubo error, o el aviso ya fue cerrado para este hijo: null
  if (patients.isPending || patients.error || isDismissed) {
    return null;
  }

  const childName = patient?.nombres_paciente;

  // Primera cita agendada o atendida: mensaje corto de confirmación (el permiso de voz sigue siendo opcional)
  if (allComplete) {
    return (
      <Crd tone="plain" className="mb-8 p-5 sm:p-6">
        <aside
          aria-label="Estado de primeros pasos"
          className="flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="grid h-10 w-10 sm:h-12 sm:w-12 shrink-0 place-items-center rounded-2xl bg-ok-soft text-ok-ink">
              <Check size={22} className="stroke-[3]" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-ink">
                {introStatus === 'atendida'
                  ? `${childName ?? 'Tu hijo o hija'} ya tuvo su primera cita`
                  : 'Su primera cita está agendada'}
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-ink-2">
                {introStatus === 'atendida'
                  ? 'Sigue su avance en Mi camino ASHA.'
                  : 'Puedes ver el día y la hora en tu agenda.'}
                {consentQuery.data && !voiceDecided
                  ? ' El permiso de voz es opcional; puedes decidirlo cuando quieras en Privacidad y consentimientos.'
                  : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Cerrar aviso de primeros pasos"
            className="shrink-0 min-h-11 min-w-11 grid place-items-center rounded-2xl p-2 text-ink-4 hover:bg-surface-2 hover:text-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </aside>
      </Crd>
    );
  }

  // Determinación del paso actual y bloqueos
  const step1Current = !step1Complete;
  const step2Current = step1Complete && !step2Complete;
  const step3Current = step1Complete && step2Complete && !step3Complete;

  const step2Blocked = !step1Complete;
  const step3Blocked = !step1Complete;

  return (
    <>
      <Crd tone="plain" className="mb-8 p-6 sm:p-8">
        <section aria-label="Primeros pasos en ASHA">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink tracking-tight">
                Tus primeros pasos en ASHA
              </h2>
              <p className="mt-1 text-sm sm:text-base text-ink-2">
                Sigue estos tres pasos para comenzar tu acompañamiento personalizado.
              </p>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-bold text-ink-2">
                  <span>{completedCount} de 3 completados</span>
                  <span>{Math.round((completedCount / 3) * 100)}%</span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-violet-100">
                  <div
                    className="h-full rounded-full bg-violet-600 transition-all duration-300 ease-out"
                    style={{ width: `${(completedCount / 3) * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <img
              src="/illustrations/ashi-hero-v1.png"
              alt=""
              width={72}
              height={72}
              className="hidden sm:block h-16 w-16 sm:h-20 sm:w-20 object-contain shrink-0"
            />
          </div>

          <ol className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6 list-none p-0">
            {/* PASO 1 */}
            <li
              className={`rounded-3xl border-2 p-5 flex flex-col justify-between transition-colors ${
                step1Current
                  ? 'border-violet-600 bg-violet-50'
                  : 'border-line bg-surface'
              }`}
              aria-current={step1Current ? 'step' : undefined}
            >
              <div>
                <div className="flex items-center justify-between">
                  {step1Complete ? (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok-ink font-bold text-sm">
                      <Check size={16} className="stroke-[3]" aria-hidden="true" />
                    </span>
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white font-extrabold text-sm">
                      1
                    </span>
                  )}
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-ink leading-snug">
                  Registra a tu hijo o hija
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-ink-2 leading-relaxed">
                  Crea su perfil para personalizar su camino y actividades.
                </p>
              </div>

              <div>
                {step1Complete ? (
                  <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-ok/30 bg-ok-soft px-3 py-1.5 text-xs font-bold text-ok-ink">
                    <Check size={14} className="stroke-[3]" aria-hidden="true" />
                    <span>Listo</span>
                  </div>
                ) : (
                  <Btn
                    variant="primary"
                    size="md"
                    onClick={() => navigate('/padre/config?tab=hijos')}
                    className="mt-4"
                  >
                    <span>Registrar hijo</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Btn>
                )}
              </div>
            </li>

            {/* PASO 2: primera cita (no depende del permiso de voz) */}
            <li
              className={`rounded-3xl border-2 p-5 flex flex-col justify-between transition-colors ${
                step2Current
                  ? 'border-violet-600 bg-violet-50'
                  : step2Blocked
                    ? 'border-line bg-surface-2 opacity-90'
                    : 'border-line bg-surface'
              }`}
              aria-current={step2Current ? 'step' : undefined}
            >
              <div>
                <div className="flex items-center justify-between">
                  {step2Complete ? (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok-ink font-bold text-sm">
                      <Check size={16} className="stroke-[3]" aria-hidden="true" />
                    </span>
                  ) : step2Current ? (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white font-extrabold text-sm">
                      2
                    </span>
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-3 border border-line font-bold text-sm">
                      2
                    </span>
                  )}
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-ink leading-snug">
                  {childName ? `Agenda la primera cita de ${childName}` : 'Agenda la primera cita'}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-ink-2 leading-relaxed">
                  Es un encuentro para conocer sus necesidades y definir los próximos pasos.
                </p>
              </div>

              <div>
                {step2Complete ? (
                  <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-ok/30 bg-ok-soft px-3 py-1.5 text-xs font-bold text-ok-ink">
                    <Check size={14} className="stroke-[3]" aria-hidden="true" />
                    <span>{introStatus === 'atendida' ? 'Primera consulta realizada' : 'Primera cita agendada'}</span>
                  </div>
                ) : step2Blocked ? (
                  <button
                    type="button"
                    disabled
                    className="mt-4 inline-flex min-h-11 items-center justify-center rounded-2xl border border-line bg-surface-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-ink-3 cursor-not-allowed"
                  >
                    Primero registra a tu hijo
                  </button>
                ) : appointmentsFailed ? (
                  <div role="alert" className="mt-4 space-y-2">
                    <p className="text-xs sm:text-sm font-bold text-danger-ink">No pudimos consultar la cita.</p>
                    <Btn variant="outline" size="md" aria-label="Reintentar consulta de cita" onClick={() => void appointmentsQuery.refetch()}>
                      Reintentar
                    </Btn>
                  </div>
                ) : appointmentsLoading ? (
                  <p role="status" className="mt-4 text-xs sm:text-sm text-ink-2">Consultando la cita…</p>
                ) : (
                  <Btn
                    variant="primary"
                    size="md"
                    onClick={() => setShowBooking(true)}
                    className="mt-4"
                  >
                    <span>Agendar cita</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Btn>
                )}
              </div>
            </li>

            {/* PASO 3: permiso de voz, opcional e independiente */}
            <li
              className={`rounded-3xl border-2 p-5 flex flex-col justify-between transition-colors ${
                step3Current
                  ? 'border-violet-600 bg-violet-50'
                  : step3Blocked
                    ? 'border-line bg-surface-2 opacity-90'
                    : 'border-line bg-surface'
              }`}
              aria-current={step3Current ? 'step' : undefined}
            >
              <div>
                <div className="flex items-center justify-between">
                  {step3Complete ? (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ok-soft text-ok-ink font-bold text-sm">
                      <Check size={16} className="stroke-[3]" aria-hidden="true" />
                    </span>
                  ) : step3Current ? (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white font-extrabold text-sm">
                      3
                    </span>
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-3 border border-line font-bold text-sm">
                      3
                    </span>
                  )}
                  <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[11px] font-bold text-ink-2 border border-line">Opcional</span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-ink leading-snug">
                  {childName ? `Decide sobre la voz de ${childName}` : 'Decide sobre la prueba de voz'}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-ink-2 leading-relaxed">
                  Permite que el terapeuta pida muestras breves de voz durante la sesión. No es necesario para agendar y se puede cambiar cuando quieras.
                </p>
              </div>

              <div>
                {step3Blocked ? (
                  <button
                    type="button"
                    disabled
                    className="mt-4 inline-flex min-h-11 items-center justify-center rounded-2xl border border-line bg-surface-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-ink-3 cursor-not-allowed"
                  >
                    Primero registra a tu hijo
                  </button>
                ) : consentFailed ? (
                  <div role="alert" className="mt-4 space-y-2">
                    <p className="text-xs sm:text-sm font-bold text-danger-ink">No pudimos consultar el permiso.</p>
                    <Btn variant="outline" size="md" aria-label="Reintentar consulta de permiso de voz" onClick={() => void consentQuery.refetch()}>
                      Reintentar
                    </Btn>
                  </div>
                ) : consentLoading ? (
                  <p role="status" className="mt-4 text-xs sm:text-sm text-ink-2">Consultando el permiso…</p>
                ) : voiceDecided ? (
                  <div className="mt-4 space-y-2">
                    <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-ok/30 bg-ok-soft px-3 py-1.5 text-xs font-bold text-ok-ink">
                    <Check size={14} className="stroke-[3]" aria-hidden="true" />
                    <span>{voiceGranted ? 'Permiso concedido' : 'Decisión registrada: sin permiso'}</span>
                  </div>
                    <div>
                      <Btn variant="outline" size="md" onClick={() => navigate('/padre/consentimiento')}>
                        Cambiar decisión
                      </Btn>
                    </div>
                  </div>
                ) : (
                  <Btn
                    variant={step3Current ? 'primary' : 'outline'}
                    size="md"
                    onClick={() => navigate('/padre/consentimiento')}
                    className="mt-4"
                  >
                    <span>Decidir sobre la voz</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Btn>
                )}
              </div>
            </li>
          </ol>
        </section>
      </Crd>

      {showBooking && patient && (
        <BookingDialog
          patientId={patient.id_paciente}
          close={() => {
            setShowBooking(false);
            void appointmentsQuery.refetch();
          }}
        />
      )}
    </>
  );
}
