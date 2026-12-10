import { useEffect, useRef, useState } from 'react';
import { FileText } from 'lucide-react';
import type { Session } from '@/modules/clinica/domain/clinical';
import { Btn } from './Btn';
import { Crd } from './Crd';
import { SessionPlan } from './SessionPlan';

export function SessionPlanView({
  appointmentId,
  session,
  embeddedInModal = false,
}: {
  appointmentId: number;
  session: Session;
  embeddedInModal?: boolean;
}) {
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const planTriggerWrapperRef = useRef<HTMLDivElement>(null);
  const closeButtonWrapperRef = useRef<HTMLDivElement>(null);
  const embeddedPlanRef = useRef<HTMLElement>(null);

  const closePlanView = () => {
    setPlanModalOpen(false);
    window.requestAnimationFrame(() => {
      planTriggerWrapperRef.current?.querySelector('button')?.focus();
    });
  };

  useEffect(() => {
    if (!embeddedInModal || !planModalOpen) return;

    window.requestAnimationFrame(() => {
      embeddedPlanRef.current?.scrollIntoView({ block: 'nearest' });
      const closeBtn = closeButtonWrapperRef.current?.querySelector('button');
      if (closeBtn) {
        closeBtn.focus();
      } else {
        embeddedPlanRef.current?.focus();
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      closePlanView();
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [embeddedInModal, planModalOpen]);

  return (
    <>
      {(!embeddedInModal || !planModalOpen) && (
        <Crd className="space-y-3 p-4">
          <div className="space-y-1">
            <h3 className="font-display text-base font-semibold text-ink">Plan de trabajo</h3>
            <p className="text-xs leading-relaxed text-ink-2">
              {embeddedInModal
                ? 'Despliega el plan completo aquí mismo para facilitar su lectura durante la sesión.'
                : 'Abre el plan completo en una vista amplia para facilitar su lectura durante la sesión.'}
            </p>
          </div>
          <div ref={planTriggerWrapperRef}>
            <Btn
              type="button"
              variant="ghost"
              size="sm"
              aria-haspopup={embeddedInModal ? undefined : 'dialog'}
              aria-expanded={embeddedInModal ? planModalOpen : undefined}
              onClick={() => setPlanModalOpen(true)}
            >
              <FileText size={16} aria-hidden="true" />
              {embeddedInModal ? 'Ver plan completo' : 'Ver plan en vista amplia'}
            </Btn>
          </div>
        </Crd>
      )}
      {embeddedInModal ? (
        planModalOpen && (
          <section
            ref={embeddedPlanRef}
            tabIndex={-1}
            role="region"
            aria-labelledby={`embedded-plan-heading-${appointmentId}`}
            className="w-full min-w-0 max-w-full space-y-3 overflow-x-hidden break-words rounded-3xl border-2 border-line bg-surface p-4 outline-none"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
              <h4
                id={`embedded-plan-heading-${appointmentId}`}
                className="font-display text-base font-semibold text-ink"
              >
                Detalle del plan
              </h4>
              <div ref={closeButtonWrapperRef}>
                <Btn
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={closePlanView}
                >
                  Volver al detalle
                </Btn>
              </div>
            </div>
            <SessionPlan session={session} />
          </section>
        )
      ) : (
        <SessionPlan
          session={session}
          modal
          open={planModalOpen}
          onClose={closePlanView}
        />
      )}
    </>
  );
}
