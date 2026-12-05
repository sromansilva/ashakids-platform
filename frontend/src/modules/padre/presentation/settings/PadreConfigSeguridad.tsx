import { useCallback, useEffect, useState } from "react";
import type { usePadreConfig } from "@/modules/padre/presentation/settings/usePadreConfig";
import { authService } from "@/modules/auth/infrastructure/authService";
import { Trash2, Lock } from "lucide-react";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Inp } from "@/shared/presentation/components/common/Inp";

type Props = Pick<ReturnType<typeof usePadreConfig>, "pwCurrent" | "setPwCurrent" | "pwNew" | "setPwNew" | "pwConfirm" | "setPwConfirm" | "setShow2FA" | "setShowDeleteAccount" | "showToast" | "pwSaving" | "handleSavePassword"> & {
  refreshKey?: number;
};
export function PadreConfigSeguridad({ pwCurrent, setPwCurrent, pwNew, setPwNew, pwConfirm, setPwConfirm, setShow2FA, setShowDeleteAccount, showToast: _showToast, pwSaving, handleSavePassword, refreshKey = 0 }: Props) {
  const [totpEnabled, setTotpEnabled] = useState<boolean | null>(null);
  const [loading2FA, setLoading2FA] = useState(true);
  const [error2FA, setError2FA] = useState<string | null>(null);

  const load2faStatus = useCallback(async () => {
    try {
      setLoading2FA(true);
      setError2FA(null);
      const status = await authService.get2faStatus();
      setTotpEnabled(Boolean(status.totp_activado));
    } catch (err: unknown) {
      setError2FA(err instanceof Error ? err.message : "No se pudo consultar el estado de 2FA.");
    } finally {
      setLoading2FA(false);
    }
  }, []);

  useEffect(() => {
    void load2faStatus();
  }, [load2faStatus, refreshKey]);

return (<div className="flex flex-col gap-5">
                <h2 className="font-display font-semibold text-ink text-xl">
                  Seguridad
                </h2>
                <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
                  <div className="flex flex-col gap-4">
                    <Inp
                      label="Contraseña actual"
                      type="password"
                      placeholder="Tu contraseña actual"
                      maxLength={128}
                      value={pwCurrent}
                      onChange={setPwCurrent}
                    />
                    <Inp
                      label="Nueva contraseña"
                      type="password"
                      placeholder="12–128 caracteres"
                      hint="Usa entre 12 y 128 caracteres."
                      minLength={12}
                      maxLength={128}
                      value={pwNew}
                      onChange={setPwNew}
                    />
                    <Inp
                      label="Confirmar contraseña"
                      type="password"
                      placeholder="Repite la nueva contraseña"
                      minLength={12}
                      maxLength={128}
                      value={pwConfirm}
                      onChange={setPwConfirm}
                    />
                    {pwNew &&
                      pwConfirm &&
                      pwNew !== pwConfirm && (
                        <p className="text-xs font-bold text-danger-ink">
                          Las contraseñas no coinciden.
                        </p>
                      )}
                    <div className="flex justify-end pt-1">
                      <Btn
                        variant="cta"
                        disabled={
                          !pwCurrent ||
                          !pwNew ||
                          !pwConfirm ||
                          pwNew !== pwConfirm ||
                          pwSaving
                        }
                        onClick={() => {
                          void handleSavePassword();
                        }}
                      >
                        <Lock size={14} /> {pwSaving ? "Guardando..." : "Cambiar contraseña"}
                      </Btn>
                    </div>
                  </div>
                  <div className="flex flex-col gap-4">
                    <Crd className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 mb-0.5">
                            <p className="font-extrabold text-sm text-ink">
                              Autenticación en dos pasos
                            </p>
                            {!loading2FA && !error2FA && totpEnabled && (
                              <Bdg color="green">Activa</Bdg>
                            )}
                          </div>
                          {loading2FA ? (
                            <p className="text-xs text-ink-3 font-medium">
                              Consultando estado de verificación en dos pasos...
                            </p>
                          ) : error2FA ? (
                            <p className="text-xs text-danger-ink font-medium">
                              {error2FA}
                            </p>
                          ) : totpEnabled ? (
                            <p className="text-xs text-ink-3 font-medium">
                              Tu cuenta está protegida con un código adicional al iniciar sesión.
                            </p>
                          ) : (
                            <p className="text-xs text-ink-3 font-medium">
                              Protege tu cuenta con un código adicional al iniciar sesión.
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {error2FA && (
                            <Btn
                              variant="secondary"
                              size="sm"
                              disabled={loading2FA}
                              onClick={() => void load2faStatus()}
                            >
                              Reintentar
                            </Btn>
                          )}
                          <Btn
                            variant="secondary"
                            size="sm"
                            onClick={() => setShow2FA(true)}
                          >
                            <Lock size={12} /> {error2FA || loading2FA || totpEnabled ? "Administrar 2FA" : "Activar 2FA"}
                          </Btn>
                        </div>
                      </div>
                    </Crd>
                    <div className="rounded-3xl p-4 bg-danger-soft border-2 border-danger/25">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-extrabold text-sm text-danger-ink mb-0.5">
                            Solicitar desactivación de la cuenta
                          </p>
                          <p className="text-xs text-danger font-medium">
                            Tu solicitud será enviada a administración para su evaluación antes de suspender la cuenta.
                          </p>
                        </div>
                        <Btn
                          variant="danger"
                          size="sm"
                          onClick={() => setShowDeleteAccount(true)}
                        >
                          <Trash2 size={12} /> Solicitar desactivación de la cuenta
                        </Btn>
                      </div>
                    </div>
                  </div>
                </div>
              </div>);
}
