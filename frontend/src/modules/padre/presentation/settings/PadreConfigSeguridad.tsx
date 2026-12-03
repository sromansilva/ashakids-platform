import type { usePadreConfig } from "@/modules/padre/presentation/settings/usePadreConfig";
import { Trash2, Lock } from "lucide-react";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Inp } from "@/shared/presentation/components/common/Inp";

type Props = Pick<ReturnType<typeof usePadreConfig>, "pwCurrent" | "setPwCurrent" | "pwNew" | "setPwNew" | "pwConfirm" | "setPwConfirm" | "setShow2FA" | "setShowDeleteAccount" | "showToast" | "pwSaving" | "handleSavePassword">;
export function PadreConfigSeguridad({ pwCurrent, setPwCurrent, pwNew, setPwNew, pwConfirm, setPwConfirm, setShow2FA, setShowDeleteAccount, showToast: _showToast, pwSaving, handleSavePassword }: Props) {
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
                          <p className="font-extrabold text-sm text-ink mb-0.5">
                            Autenticación en dos pasos
                          </p>
                          <p className="text-xs text-ink-3 font-medium">
                            Protege tu cuenta con un código
                            adicional al iniciar sesión.
                          </p>
                        </div>
                        <Btn
                          variant="secondary"
                          size="sm"
                          onClick={() => setShow2FA(true)}
                        >
                          <Lock size={12} /> Activar 2FA
                        </Btn>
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
