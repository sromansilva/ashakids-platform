import { useEffect, useState } from 'react';
import { Info, ShieldAlert, ShieldCheck, Sparkles, X } from 'lucide-react';
import { clinicaService } from '@/modules/clinica/infrastructure/clinicalService';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';
import { Modal } from '@/shared/presentation/components/common/Modal';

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
  const [revokeConfirmOpen, setRevokeConfirmOpen] = useState(false);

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

      <div className="rounded-2xl bg-violet-50 p-3 text-[11px] text-ink-2 flex items-start gap-2">
        <Info size={14} className="text-violet-600 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-snug">
          El audio no se guarda como archivo. La transcripción clínica y de juegos se elimina a los 30 días; la evaluación clínica, observaciones, indicadores y progreso no se eliminan con ella. La transcripción clínica requiere revisión profesional, los indicadores son de apoyo (no diagnóstico) y las actividades sin voz siguen disponibles si revocas este permiso.
        </p>
      </div>

      {notice && (
        <p className="text-xs font-bold text-violet-700" role="status">
          {notice}
        </p>
      )}

      <div>
        {loading ? (
          <Btn
            variant="outline"
            size="md"
            disabled
            className="w-full"
          >
            Consultando autorización…
          </Btn>
        ) : loadError ? (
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
            onClick={() => setRevokeConfirmOpen(true)}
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

      <Modal
        open={revokeConfirmOpen}
        onClose={() => {
          if (!saving) setRevokeConfirmOpen(false);
        }}
        title={`Revocar autorización de ${patientName}`}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-2">
            Al confirmar, se bloquean nuevas evaluaciones de IA para {patientName}, se purgan las capturas temporales de sesiones en curso y el servidor vuelve a revisar el consentimiento antes de guardar el resultado.
          </p>
          <p className="text-xs text-ink-3">
            La evaluación fonoaudiológica manual y las actividades sin micrófono seguirán disponibles.
          </p>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Btn
              variant="outline"
              size="md"
              disabled={saving}
              onClick={() => setRevokeConfirmOpen(false)}
            >
              Cancelar
            </Btn>
            <Btn
              variant="danger"
              size="md"
              disabled={saving}
              onClick={async () => {
                await handleToggleConsent(false);
                setRevokeConfirmOpen(false);
              }}
            >
              {saving ? 'Revocando…' : 'Confirmar revocación'}
            </Btn>
          </div>
        </div>
      </Modal>
    </Crd>
  );
}
