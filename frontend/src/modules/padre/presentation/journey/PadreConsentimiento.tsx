import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, Info } from 'lucide-react';
import type { View } from '@/shared/domain/types/navigation';
import { useSelectedFamilyPatient } from '@/modules/padre/application/useSelectedFamilyPatient';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { ChildConsentCard } from './ChildConsentCard';

export function PadreConsentimiento(_props: { go: (view: View) => void }) {
  const navigate = useNavigate();
  const { patients, children } = useSelectedFamilyPatient();
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <PageShell>
      <PageHeader
        title="Privacidad y consentimientos"
        description="El permiso de voz es opcional y se configura por hijo para sesiones clínicas y juegos."
      />

      <Crd tone="violet" className="p-4 sm:p-5">
        <button
          type="button"
          onClick={() => setInfoOpen((open) => !open)}
          aria-expanded={infoOpen}
          aria-controls="consent-audio-info"
          className="flex min-h-11 w-full items-center justify-between gap-3 text-left font-display text-base font-semibold text-ink cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Info size={18} className="shrink-0 text-violet-600" aria-hidden="true" />
            <span>Cómo usamos el audio</span>
          </span>
          <ChevronDown
            size={18}
            className={`shrink-0 text-violet-600 transition-transform ${infoOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
        <div
          id="consent-audio-info"
          hidden={!infoOpen}
          className="mt-3 max-w-[75ch] space-y-2 border-t border-violet-200 pt-3 text-sm leading-relaxed text-ink-2"
        >
          <p>
            La atención y las actividades sin micrófono siguen disponibles si no autorizas o si revocas el permiso. El permiso es opcional, se guarda por hijo y puede revocarse en cualquier momento.
          </p>
          <p>
            El audio se procesa temporalmente para obtener una transcripción y no se guarda como archivo. En sesiones clínicas, la transcripción queda sujeta a revisión del terapeuta, no se divulga antes de que el profesional la confirme y se elimina tras 30 días desde que se registra la evaluación (conservando la evaluación, observaciones, indicadores y reportes). Junto a la transcripción, el terapeuta puede ver indicadores de apoyo calculados desde el texto, sin validación clínica; esos indicadores no se muestran a la familia.
          </p>
          <p>
            En juegos de voz, la transcripción del intento se elimina tras 30 días desde que se registra el intento, preservando el progreso, el puntaje y las estrellas.
          </p>
        </div>
      </Crd>

      <RemoteFeedback pending={patients.isPending} error={patients.error} retry={() => void patients.refetch()} />

      {patients.isSuccess && !patients.error && children.length === 0 && (
        <Crd tone="plain" className="p-6">
          <p className="text-sm text-ink-2">Aún no hay perfiles infantiles activos en esta cuenta.</p>
          <Btn size="lg" className="mt-4" onClick={() => navigate('/padre/config?tab=hijos')}>
            Gestionar hijos
          </Btn>
        </Crd>
      )}

      {children.length > 0 && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {children.map((child) => (
            <ChildConsentCard
              key={child.id_paciente}
              patientId={child.id_paciente}
              patientName={`${child.nombres_paciente} ${child.apellidos_paciente ?? ''}`.trim()}
            />
          ))}
        </div>
      )}
    </PageShell>
  );
}
