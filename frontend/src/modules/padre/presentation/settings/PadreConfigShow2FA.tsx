import { useEffect, useState } from "react";
import type { usePadreConfig } from "@/modules/padre/presentation/settings/usePadreConfig";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Inp } from "@/shared/presentation/components/common/Inp";
import { authService } from "@/modules/auth/infrastructure/authService";
import type { TwoFactorSetupData } from "@/modules/auth/domain/auth";
import { CheckCircle2, Copy, Loader2, ShieldAlert, ShieldCheck, X } from "lucide-react";

type Props = Pick<ReturnType<typeof usePadreConfig>, "setShow2FA" | "setTwoFADone" | "twoFADone" | "showToast">;

export function PadreConfigShow2FA({ setShow2FA, setTwoFADone, twoFADone: _twoFADone, showToast }: Props) {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [setupPassword, setSetupPassword] = useState("");
  const [currentCode, setCurrentCode] = useState("");
  const [setupData, setSetupData] = useState<TwoFactorSetupData | null>(null);
  const [code, setCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadStatus() {
      try {
        setLoading(true);
        const status = await authService.get2faStatus();
        if (!active) return;
        setIsEnabled(status.totp_activado);


      } catch (err: unknown) {
        if (!active) return;
        setErrorMessage(err instanceof Error ? err.message : "No se pudo cargar la configuración 2FA.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadStatus();
    return () => {
      active = false;
    };
  }, []);

  const handleStartSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !setupPassword || (isEnabled && currentCode.length !== 6)) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const data = await authService.setup2fa({ password: setupPassword, current_code: isEnabled ? currentCode : undefined });
      setSetupData(data);
      setSetupPassword("");
      setCurrentCode("");
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "No se pudo iniciar la configuración 2FA.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySecret = async () => {
    if (!setupData?.secret) return;
    try {
      await navigator.clipboard.writeText(setupData.secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleConfirmSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().length !== 6 || submitting) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await authService.confirm2faSetup(code.trim());
      setIsEnabled(true);
      setSetupData(null);
      setReplacing(false);
      setCode("");
      setTwoFADone(true);
      showToast("Autenticación en dos pasos (2FA) activada con éxito.");
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Código de verificación incorrecto.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDisable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await authService.disable2fa({ password: disablePassword.trim() || undefined });
      setIsEnabled(false);
      setShowDisableConfirm(false);
      showToast("Autenticación en dos pasos desactivada.");
      setShow2FA(false);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "No se pudo desactivar 2FA.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="modal-2fa-title" className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-ink/50 backdrop-blur-xs"
        onClick={() => {
          setShow2FA(false);
          setTwoFADone(false);
        }}
      />
      <Crd className="relative w-full max-w-md p-6 sm:p-7 text-center max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={() => {
            setShow2FA(false);
            setTwoFADone(false);
          }}
          className="absolute top-4 right-4 min-w-11 min-h-11 rounded-full bg-surface-2 hover:bg-violet-100 text-ink-2 flex items-center justify-center cursor-pointer transition-colors"
          aria-label="Cerrar modal"
        >
          <X size={16} />
        </button>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3">
            <Loader2 size={32} className="animate-spin text-violet-600" />
            <p className="text-xs font-bold text-ink-2">Cargando configuración de seguridad…</p>
          </div>
        ) : isEnabled && !replacing ? (
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-ok-soft text-ok-ink flex items-center justify-center mb-3 border border-ok/30">
              <ShieldCheck size={32} />
            </div>
            <h2 id="modal-2fa-title" className="font-display text-xl font-semibold text-ink">2FA Activado</h2>
            <p className="text-xs font-semibold text-ink-2 mt-1.5 mb-5 max-w-xs">
              Tu cuenta está protegida. Al iniciar sesión, se te solicitará el código de 6 dígitos de tu aplicación autenticadora.
            </p>

            {errorMessage && (
              <div role="alert" className="w-full mb-4 p-3 rounded-2xl bg-danger-soft border border-danger/30 text-danger-ink text-xs font-bold text-left flex items-start gap-2">
                <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {showDisableConfirm ? (
              <form onSubmit={handleDisable2fa} className="w-full bg-surface-2 rounded-2xl p-4 border border-line mb-4 text-left space-y-3">
                <p className="text-xs font-black text-ink">Confirmar desactivación</p>
                <p className="text-[11px] font-semibold text-ink-2">
                  Ingresa tu contraseña actual para confirmar la desactivación del segundo factor:
                </p>
                <Inp
                  type="password"
                  placeholder="Tu contraseña actual"
                  value={disablePassword}
                  onChange={setDisablePassword}
                />
                <div className="flex gap-2">
                  <Btn
                    type="submit"
                    variant="danger"
                    size="sm"
                    className="flex-1"
                    disabled={submitting}
                  >
                    {submitting ? "Desactivando…" : "Desactivar 2FA"}
                  </Btn>
                  <Btn
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowDisableConfirm(false)}
                  >
                    Cancelar
                  </Btn>
                </div>
              </form>
            ) : (
              <div className="w-full flex flex-col gap-2.5">
                <Btn
                  variant="cta"
                  className="w-full justify-center"
                  onClick={() => {
                    setShow2FA(false);
                    setTwoFADone(false);
                  }}
                >
                  Entendido
                </Btn>
                <Btn
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => { setReplacing(true); setErrorMessage(null); }}
                  className="text-violet-600 hover:text-violet-700"
                >
                  Reemplazar autenticación en dos pasos
                </Btn>
                <Btn
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDisableConfirm(true)}
                  className="text-danger hover:text-danger-ink"
                >
                  Desactivar autenticación en dos pasos
                </Btn>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="w-14 h-14 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center mb-2">
              <ShieldCheck size={28} />
            </div>
            <h2 id="modal-2fa-title" className="font-display text-xl font-semibold text-ink">{isEnabled ? "Reemplazar" : "Activar"} autenticación en dos pasos</h2>
            <p className="text-xs font-semibold text-ink-2 mt-1 mb-4 max-w-sm">
              {setupData ? "Escanea el código con tu aplicación autenticadora." : "Confirma tu identidad para continuar."}
            </p>

            {errorMessage && (
              <div role="alert" className="w-full mb-3 p-2.5 rounded-2xl bg-danger-soft border border-danger/30 text-danger-ink text-xs font-bold text-left flex items-start gap-2">
                <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {!setupData && <form onSubmit={handleStartSetup} className="w-full space-y-3 text-left">
              <Inp
                label="Contraseña actual"
                type="password"
                value={setupPassword}
                onChange={setSetupPassword}
              />
              {isEnabled && (
                <Inp
                  label="Código 2FA actual"
                  type="text"
                  maxLength={6}
                  value={currentCode}
                  onChange={(v) => setCurrentCode(v.replace(/\D/g, ""))}
                />
              )}
              <Btn type="submit" variant="cta" className="w-full justify-center" disabled={submitting || !setupPassword || (isEnabled && currentCode.length !== 6)}>{submitting ? "Preparando..." : "Continuar"}</Btn>
              {isEnabled && <Btn type="button" variant="ghost" size="sm" onClick={() => { setReplacing(false); setErrorMessage(null); setSetupPassword(""); setCurrentCode(""); }} className="w-full">Cancelar</Btn>}
            </form>}

            {setupData?.qr_code && (
              <div className="mb-4 flex flex-col items-center">
                <div className="p-3 rounded-2xl bg-surface-2 border border-line">
                  <img
                    src={setupData.qr_code}
                    alt="Código QR para vincular autenticador"
                    className="w-44 h-44 object-contain rounded-xl"
                  />
                </div>

                <div className="mt-3 flex items-center gap-1.5 bg-violet-100 px-3 py-1.5 rounded-xl max-w-xs">
                  <span className="text-[11px] font-mono font-bold text-violet-700 break-all select-all">
                    {setupData.manual_code}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopySecret}
                    className="shrink-0 p-1 rounded-md text-violet-600 hover:bg-violet-200 transition-colors cursor-pointer"
                    title="Copiar clave manual"
                  >
                    {copied ? <CheckCircle2 size={14} className="text-ok-ink" /> : <Copy size={14} />}
                  </button>
                </div>
                <span className="text-[10px] text-ink-3 mt-1">Clave de configuración manual</span>
              </div>
            )}

            {setupData && <form onSubmit={handleConfirmSetup} className="w-full space-y-3">
              <div>
                <label htmlFor="confirm-2fa-input" className="block text-xs font-bold text-ink mb-1 text-left">
                  Ingresa el código de 6 dígitos de tu app:
                </label>
                <input
                  id="confirm-2fa-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  disabled={submitting}
                  className="w-full min-h-12 py-2.5 px-3 rounded-2xl border-2 border-line bg-surface-2 focus:bg-surface text-center font-mono tracking-widest text-lg font-black text-ink focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-violet-500"
                  autoComplete="one-time-code"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <Btn
                  type="submit"
                  variant="cta"
                  className="flex-1 justify-center"
                  disabled={submitting || code.trim().length !== 6}
                >
                  {submitting ? (
                    <><Loader2 size={16} className="animate-spin" /><span>Verificando…</span></>
                  ) : (
                    "Confirmar y activar"
                  )}
                </Btn>
                <Btn
                  type="button"
                  variant="secondary"
                  onClick={() => setShow2FA(false)}
                  disabled={submitting}
                >
                  Cancelar
                </Btn>
              </div>
            </form>}
          </div>
        )}
      </Crd>
    </div>
  );
}
