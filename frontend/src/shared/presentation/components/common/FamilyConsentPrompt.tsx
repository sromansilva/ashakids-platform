import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { clinicaService } from '@/modules/clinica/infrastructure/clinicalService';
import { Btn } from './Btn';

export function FamilyConsentPrompt({ patientId, patientName }: { patientId: number; patientName: string }) {
  const client = useQueryClient();
  const consent = useQuery({
    queryKey: ['appointment-ai-consent', patientId],
    queryFn: () => clinicaService.getConsent(patientId),
    enabled: Number.isInteger(patientId) && patientId > 0,
    retry: false,
  });
  const [dismissed, setDismissed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (dismissed || consent.data?.estado !== 'NO_SOLICITADO') return null;

  const respond = async (estado: 'CONCEDIDO' | 'REVOCADO') => {
    setSaving(true);
    setError('');
    try {
      await clinicaService.grantConsent({
        id_paciente: patientId,
        tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA',
        estado,
      });
      client.setQueryData(['appointment-ai-consent', patientId], {
        id_paciente: patientId,
        consentido: estado === 'CONCEDIDO',
        estado,
        tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA',
        fecha_concesion: estado === 'CONCEDIDO' ? new Date().toISOString() : null,
      });
      client.invalidateQueries({ queryKey: ['appointment-ai-consent', patientId] });
      setDismissed(true);
    } catch {
      setError('No se pudo guardar tu decisión. Puedes intentarlo de nuevo o cambiarla en Privacidad.');
    } finally {
      setSaving(false);
    }
  };

  if (consent.isPending || consent.error || consent.data?.estado !== 'NO_SOLICITADO') return null;

  return (
    <section
      className="rounded-3xl border-2 border-violet-200 bg-violet-50 p-5"
      role="dialog"
      aria-labelledby="family-ai-consent-title"
      aria-describedby="family-ai-consent-description"
    >
      <p className="text-xs font-bold text-violet-700">Permiso opcional de voz</p>
      <h2 id="family-ai-consent-title" className="mt-1.5 font-display text-lg font-semibold text-ink">¿Autorizas una prueba breve de voz?</h2>
      <p id="family-ai-consent-description" className="mt-2 text-sm leading-relaxed text-ink-2">
        Si aceptas, durante la sesión el terapeuta podrá solicitar una muestra de 2 a 3 segundos de la voz de {patientName}. Se procesa para obtener una transcripción preliminar que el profesional revisa. El audio no se guarda y nunca se toma de Google Meet. La transcripción clínica queda guardada por un máximo de 30 días desde su registro y luego se elimina, mientras la evaluación clínica, las observaciones y los reportes permanecen.
      </p>
      <p className="mt-3 rounded-2xl bg-surface p-3 text-xs leading-relaxed text-ink">
        Es opcional y puedes revocar el permiso desde Privacidad. Tu decisión no cambia el acceso a la atención ni a la sesión.
      </p>
      {error && <p role="alert" className="mt-3 text-sm font-bold text-danger-ink">{error}</p>}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Btn variant="ghost" disabled={saving} onClick={() => setDismissed(true)}>Decidir más tarde</Btn>
        <Btn variant="outline" disabled={saving} onClick={() => void respond('REVOCADO')}>No autorizar IA</Btn>
        <Btn variant="primary" disabled={saving} onClick={() => void respond('CONCEDIDO')}>{saving ? 'Guardando…' : 'Sí, autorizo'}</Btn>
      </div>
    </section>
  );
}
