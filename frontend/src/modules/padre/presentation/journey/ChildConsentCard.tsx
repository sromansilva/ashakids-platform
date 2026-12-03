import { useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck, Sparkles, X } from 'lucide-react';
import { clinicaService } from '@/modules/clinica/infrastructure/clinicalService';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';

interface ChildConsentCardProps {
  patientId: number;
  patientName: string;
}

export function ChildConsentCard({ patientId, patientName }: ChildConsentCardProps) {
  const [consentGranted, setConsentGranted] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const fetchConsent = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const res = await clinicaService.getConsent(patientId);
        if (active) {
          setConsentGranted(res.consentido);
        }
      } catch {
        if (active) {
          setConsentGranted(null);
          setLoadError(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    if (patientId > 0) void fetchConsent();
    return () => {
      active = false;
    };
  }, [patientId, attempt]);

  const handleToggleConsent = async (grant: boolean) => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await clinicaService.grantConsent({
        id_paciente: patientId,
        tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA',
        estado: grant ? 'CONCEDIDO' : 'REVOCADO',
      });
      setConsentGranted(res.consentido);
      setNotice(
        grant
          ? 'Consentimiento otorgado con éxito para evaluaciones fonológicas asistidas.'
          : 'Consentimiento revocado. La plataforma utilizará únicamente evaluación fonoaudiológica manual.',
      );
    } catch {
      setNotice('No se pudo actualizar el estado de consentimiento. Intenta nuevamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Crd tone="plain" className="flex flex-col justify-between gap-4 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${
              consentGranted ? 'bg-ok-soft text-ok-ink' : 'bg-warn-soft text-warn-ink'
            }`}
          >
            {consentGranted ? (
              <ShieldCheck size={22} aria-hidden="true" />
            ) : (
              <ShieldAlert size={22} aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-ink break-words">
              {patientName}
            </h2>
          </div>
        </div>
        <div className="shrink-0">
          <Bdg
            color={
              loading
                ? 'gray'
                : loadError
                  ? 'red'
                  : consentGranted
                    ? 'green'
                    : 'orange'
            }
          >
            {loading
              ? 'Consultando…'
              : loadError
                ? 'No pudimos consultar el permiso'
                : consentGranted
                  ? 'Autorización activa'
                  : 'Sin autorización'}
          </Bdg>
        </div>
      </div>

      {loadError && (
        <p role="alert" className="text-xs font-bold text-danger-ink">
          No pudimos consultar el permiso. Tu decisión no ha cambiado; vuelve a intentarlo para verla.
        </p>
      )}

      {notice && (
        <p className="text-xs font-bold text-violet-700" role="status">
          {notice}
        </p>
      )}

      <div>
        {loadError ? (
          <Btn
            variant="outline"
            size="md"
            onClick={() => setAttempt((n) => n + 1)}
            className="w-full"
          >
            Reintentar
          </Btn>
        ) : consentGranted ? (
          <Btn
            variant="danger"
            size="md"
            disabled={saving || loading}
            onClick={() => void handleToggleConsent(false)}
            className="w-full"
          >
            <X size={15} aria-hidden="true" />
            <span>Revocar autorización</span>
          </Btn>
        ) : (
          <Btn
            variant="cta"
            size="md"
            disabled={saving || loading}
            onClick={() => void handleToggleConsent(true)}
            className="w-full"
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>{saving ? 'Guardando…' : 'Autorizar uso de IA fonológica'}</span>
          </Btn>
        )}
      </div>
    </Crd>
  );
}
