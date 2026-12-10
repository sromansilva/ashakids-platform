import { useState, useEffect } from 'react';
import { ShieldCheck, ShieldAlert, Sparkles, Check, X, Info } from 'lucide-react';
import { clinicaService } from '@/modules/clinica/infrastructure/clinicalService';
import { Btn } from './Btn';
import { Modal } from './Modal';

interface FamilyConsentManagerProps {
  patientId: number;
  patientName?: string;
  onConsentChange?: (granted: boolean) => void;
}
export function FamilyConsentManager({
  patientId,
  patientName = 'tu hijo(a)',
  onConsentChange,
}: FamilyConsentManagerProps) {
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
      onConsentChange?.(res.consentido);
      setNotice(
        grant
          ? 'Consentimiento otorgado con éxito para evaluaciones fonológicas asistidas.'
          : 'Consentimiento revocado. La plataforma utilizará únicamente evaluación fonoaudiológica manual.'
      );
    } catch {
      setNotice('No se pudo actualizar el estado de consentimiento. Intenta nuevamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-3xl border-2 border-line bg-surface-2 p-4 transition-all">
      <div className="flex items-start gap-3">
        <div
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${
            consentGranted
              ? 'bg-ok-soft text-ok-ink'
              : 'bg-warn-soft text-warn-ink'
          }`}
        >
          {consentGranted ? <ShieldCheck size={22} aria-hidden="true" /> : <ShieldAlert size={22} aria-hidden="true" />}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-extrabold text-ink flex items-center gap-1.5">
              Consentimiento para evaluación asistida por IA
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  consentGranted
                    ? 'bg-ok-soft text-ok-ink border border-ok/25'
                    : 'bg-warn-soft text-warn-ink border border-warn/25'
                }`}
              >
                {loading
                  ? 'Consultando…'
                  : loadError
                  ? 'No pudimos consultar el permiso'
                  : consentGranted
                  ? 'Autorización activa'
                  : 'Sin autorización'}
              </span>
            </h4>
          </div>

          <p className="mt-1 text-xs text-ink-2 leading-relaxed">
            Permite el reconocimiento de voz experimental para actividades clínicas y juegos de voz de <strong>{patientName}</strong>.
          </p>

          <div className="mt-2.5 rounded-2xl bg-violet-50 p-2.5 text-[11px] text-ink-2 flex items-start gap-2">
            <Info size={14} className="text-violet-600 shrink-0 mt-0.5" />
            <p className="leading-snug">
              El audio no se guarda como archivo. La transcripción clínica y de juegos se elimina a los 30 días; la evaluación clínica, observaciones, indicadores y progreso no se eliminan con ella. La transcripción clínica requiere revisión profesional, los indicadores son de apoyo (no diagnóstico) y las actividades sin voz siguen disponibles si revocas este permiso.
            </p>
          </div>

          {notice && (
            <p className="mt-2 text-xs font-bold text-violet-700">
              {notice}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {loadError ? (
              <>
                <p role="alert" className="w-full text-xs font-bold text-danger-ink">
                  No pudimos consultar el permiso. Tu decisión no ha cambiado; vuelve a intentarlo para verla.
                </p>
                <Btn variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)} className="text-xs">
                  Reintentar
                </Btn>
              </>
            ) : consentGranted ? (
              <Btn
                variant="danger"
                size="sm"
                disabled={saving || loading}
                onClick={() => setRevokeConfirmOpen(true)}
                className="text-xs"
              >
                <X size={13} />
                Revocar autorización
              </Btn>
            ) : (
              <Btn
                variant="cta"
                size="sm"
                disabled={saving || loading}
                onClick={() => void handleToggleConsent(true)}
                className="text-xs"
              >
                <Sparkles size={13} className="mr-1" />
                {saving ? 'Guardando…' : 'Autorizar uso de IA fonológica'}
              </Btn>
            )}

            {consentGranted && (
              <span className="text-[11px] font-medium text-ok-ink flex items-center gap-1">
                <Check size={13} /> El terapeuta puede aplicar pruebas rápidas en vivo
              </span>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={revokeConfirmOpen}
        onClose={() => {
          if (!saving) setRevokeConfirmOpen(false);
        }}
        title={`Revocar autorización de ${patientName}`}
        size="sm"
        zIndexClass="z-[1050]"
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-ink-2">
            Al confirmar, se bloquean nuevas evaluaciones de IA para {patientName}, se purgan las capturas temporales de sesiones en curso y el servidor vuelve a revisar el consentimiento antes de guardar el resultado.
          </p>
          <p className="text-xs text-ink-3">
            La evaluación fonoaudiológica manual y las actividades sin voz seguirán disponibles.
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
    </div>
  );
}
