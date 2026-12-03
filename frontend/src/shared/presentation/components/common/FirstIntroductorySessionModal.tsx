import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Sparkles, CheckCircle2, X, ArrowRight } from 'lucide-react';
import { useSelectedFamilyPatient } from '@/modules/padre/application/useSelectedFamilyPatient';
import { patientsService } from '@/modules/clinica/infrastructure/clinicalService';
import { View } from '@/shared/domain/types/navigation';
import { Btn } from './Btn';

interface Props {
  go?: (v: View) => void;
}

export function FirstIntroductorySessionModal({ go }: Props) {
  const navigate = useNavigate();
  const { patient } = useSelectedFamilyPatient();
  const [isOpen, setIsOpen] = useState(false);
  const [targetChild, setTargetChild] = useState<{ id: number; name: string } | null>(null);

  useEffect(() => {
    if (!patient?.id_paciente) return;
    const childId = patient.id_paciente;
    const childName = patient.nombres_paciente;

    const alreadyShown = localStorage.getItem(`ashakids:first-intro-shown:${childId}`) === 'true';
    if (alreadyShown) return;

    const isPending = localStorage.getItem(`ashakids:pending-first-intro:${childId}`) === 'true';
    if (!isPending) return;

    let cancelled = false;
    async function checkChildJourney() {
      try {
        const journey = await patientsService.journey(childId);
        if (cancelled) return;
        if (!journey.introduccion_atendida && !journey.introduccion_pendiente) {
          localStorage.setItem(`ashakids:first-intro-shown:${childId}`, 'true');
          localStorage.removeItem(`ashakids:pending-first-intro:${childId}`);
          setTargetChild({ id: childId, name: childName });
          setIsOpen(true);
        } else {
          // If the child already has an appointment/attended session, mark as shown
          localStorage.setItem(`ashakids:first-intro-shown:${childId}`, 'true');
          localStorage.removeItem(`ashakids:pending-first-intro:${childId}`);
        }
      } catch {
        // If query fails, keep pending
      }
    }

    void checkChildJourney();

    return () => {
      cancelled = true;
    };
  }, [patient?.id_paciente, patient?.nombres_paciente]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  if (!isOpen || !targetChild) return null;

  const handleBookSession = () => {
    setIsOpen(false);
    if (go) {
      go('padre/agenda' as View);
    }
    navigate('/padre/agenda?booking=true');
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-intro-modal-title"
        aria-describedby="first-intro-modal-desc"
        className="relative bg-surface w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[32px] border-2 border-line flex flex-col p-6 sm:p-8"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Cerrar aviso de sesión introductoria"
          className="absolute top-5 right-5 w-11 h-11 rounded-full bg-surface-2 hover:bg-violet-100 text-ink-2 hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-violet-100 flex items-center justify-center p-2">
              <img
                src="/illustrations/family-ashi-wave-v88.png"
                alt="Ashi te da la bienvenida"
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/illustrations/ashi-hero-v1.png';
                }}
              />
            </div>
            <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-violet-600 text-white flex items-center justify-center">
              <Sparkles size={14} />
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 text-violet-600 text-xs font-bold mb-2">
            Primer paso para {targetChild.name}
          </span>

          <h2 id="first-intro-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-ink tracking-tight">
            Agenda su primera consulta
          </h2>

          <p id="first-intro-modal-desc" className="text-sm font-semibold text-ink-2 mt-2.5 leading-relaxed max-w-md">
            Para iniciar el recorrido de <strong className="text-ink">{targetChild.name}</strong>, el primer paso es agendar una primera consulta: un encuentro para conocer sus necesidades y definir los próximos pasos. Si corresponde, el especialista preparará después un plan de trabajo.
          </p>

          <div className="w-full bg-surface-2 rounded-2xl p-4 my-5 border-2 border-line text-left space-y-2.5">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 size={16} className="text-violet-600 mt-0.5 shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-ink">
                Encuentro para conocer sus necesidades y definir próximos pasos
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 size={16} className="text-violet-600 mt-0.5 shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-ink">
                Modalidad virtual (Meet) o presencial a tu elección
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckCircle2 size={16} className="text-violet-600 mt-0.5 shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-ink">
                Elige el profesional de tu preferencia y el horario ideal
              </span>
            </div>
          </div>

          <div className="w-full flex flex-col sm:flex-row items-center gap-3">
            <Btn
              variant="primary"
              size="lg"
              onClick={handleBookSession}
              className="w-full sm:flex-1"
            >
              <CalendarDays size={17} />
              <span>Agendar cita</span>
              <ArrowRight size={15} />
            </Btn>
            <Btn
              variant="outline"
              size="lg"
              onClick={handleClose}
              className="w-full sm:w-auto"
            >
              En otro momento
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

