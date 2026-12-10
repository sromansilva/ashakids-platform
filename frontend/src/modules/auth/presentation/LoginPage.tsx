/**
 * Página de Login conectada a FastAPI (POST /api/v1/auth/login).
 * Presentación de acceso con la marca ASHAKids; conserva useAuth().
 * Identificador de acceso: codigo_usuario (VARCHAR(6)).
 */

import { Link, useLocation } from "react-router-dom";
import React, { useRef, useState } from "react";
import { ArrowRight, ChevronLeft, CircleAlert, Clock, Loader2, Lock, ShieldCheck, User as UserIcon } from "lucide-react";
import { Isotipo } from "@/shared/presentation/components/illustrations/Isotipo";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Inp } from "@/shared/presentation/components/common/Inp";
import { useAuth } from "@/modules/auth/application/useAuth";
import { SemanticRole } from "@/modules/auth/domain/auth";
import { getAshaKidsWhatsAppUrl } from "@/shared/domain/contact";

interface LoginPageProps {
  onSuccess: (role: SemanticRole) => void;
  onGoHome: () => void;
  onForgotPassword?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onSuccess,
  onGoHome,
  onForgotPassword,
}) => {
  const { login, verify2fa } = useAuth();
  const location = useLocation();
  const inactivityNotice = (location.state as { inactivityNotice?: string } | null)?.inactivityNotice;
  const [isLoading, setIsLoading] = useState(false);
  const [codigoUsuario, setCodigoUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mfaTicket, setMfaTicket] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const submitting = useRef(false);

  const handleSubmit = async (e?: React.FormEvent, customCodigo?: string, customPass?: string) => {
    if (e) e.preventDefault();
    if (submitting.current) return;
    setErrorMessage(null);

    const codigoToSend = (customCodigo || codigoUsuario).trim();
    const passToSend = customPass || password;

    if (!codigoToSend || !passToSend) {
      setErrorMessage("Por favor ingresa tu código de usuario y contraseña.");
      return;
    }

    submitting.current = true;
    setIsLoading(true);
    try {
      const res = await login({ codigo_usuario: codigoToSend, password: passToSend, remember });
      if (res.requires_2fa && res.mfa_ticket) {
        setMfaTicket(res.mfa_ticket);
        setTwoFactorCode("");
      } else if (res.user) {
        onSuccess(res.user.rol);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al iniciar sesión.";
      setErrorMessage(msg);
    } finally {
      submitting.current = false;
      setIsLoading(false);
    }
  };

  const handleVerify2fa = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!mfaTicket || submitting.current) return;

    const cleanCode = twoFactorCode.trim();
    if (cleanCode.length !== 6) {
      setErrorMessage("Por favor ingresa el código completo de 6 dígitos.");
      return;
    }

    submitting.current = true;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const user = await verify2fa(mfaTicket, cleanCode, remember);
      onSuccess(user.rol);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Código de verificación incorrecto.";
      setErrorMessage(msg);
    } finally {
      submitting.current = false;
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-canvas text-ink flex flex-col overflow-x-hidden">
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-5 pb-2 sm:pb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-2.5 font-display text-xl font-bold text-ink cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-300 rounded-2xl px-2 py-1"
          aria-label="Ir al inicio de AshaKids"
        >
          <Isotipo size={32} />
          <span>
            Asha<span className="text-violet-600">Kids</span>
          </span>
        </button>
        <Btn variant="outline" size="sm" onClick={onGoHome}>
          <ChevronLeft size={16} /> Volver al inicio
        </Btn>
      </header>

      <div className="flex-1 flex items-start lg:items-center justify-center px-4 sm:px-6 py-3 sm:py-10">
        <div className="asha-card rounded-[32px] w-full max-w-4xl p-4 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-[0.95fr_1.05fr] gap-5 lg:gap-10 items-center">
          <Crd
            tone="violet"
            className="order-2 lg:order-1 p-4 sm:p-7 flex flex-col items-center lg:items-start text-center lg:text-left"
            aria-labelledby="login-welcome-title"
          >
            <img
              src="/illustrations/ashi-hero-v1.png"
              alt="Ashi saludando en AshaKids"
              className="w-24 h-24 sm:w-44 sm:h-44 lg:w-48 lg:h-48 object-contain mb-3 sm:mb-4 mx-auto"
            />
            <h2 id="login-welcome-title" className="font-display text-2xl sm:text-[26px] font-semibold text-ink leading-tight">
              El acompañamiento{" "}
              <span className="text-violet-600">que tu hijo merece</span>
            </h2>
            <p className="mt-2.5 text-sm text-ink-2 font-medium leading-relaxed max-w-prose">
              Conectamos familias y terapeutas certificados para acompañar el desarrollo del lenguaje y aprender jugando.
            </p>
            <div className="mt-5 w-full space-y-2.5 text-left">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-ink">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-600 shrink-0" />
                <span>Terapeutas certificados y planes a medida</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-ink">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shrink-0" />
                <span>Mundo ASHA con actividades lúdicas guiadas</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-ink">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-500 shrink-0" />
                <span>Monitoreo continuo y reportes de progreso</span>
              </div>
            </div>
          </Crd>

          <section className="order-1 lg:order-2 w-full min-w-0" aria-labelledby="login-title">
            <h1 id="login-title" className="font-display text-2xl sm:text-3xl font-semibold text-ink">
              {mfaTicket ? "Verificación en dos pasos" : "Bienvenido de vuelta"}
            </h1>
            <p className="mt-1 mb-4 sm:mt-1.5 sm:mb-6 text-sm sm:text-base text-ink-2 font-medium leading-relaxed">
              {mfaTicket
                ? "Introduce el código de 6 dígitos generado por tu app Google o Microsoft Authenticator."
                : "Inicia sesión con tu código de usuario de AshaKids."}
            </p>

            {inactivityNotice && !errorMessage && !mfaTicket && (
              <div role="status" className="mb-4 flex items-center gap-2.5 p-3.5 rounded-2xl bg-violet-100 border-2 border-violet-200 text-ink text-xs sm:text-sm font-semibold">
                <Clock size={18} className="text-violet-600 shrink-0" />
                <span>{inactivityNotice}</span>
              </div>
            )}

            {errorMessage && (
              <div role="alert" className="mb-4 flex items-center gap-2.5 p-3.5 rounded-2xl bg-danger-soft border-2 border-danger/30 text-danger-ink text-xs sm:text-sm font-bold">
                <CircleAlert size={18} className="shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {mfaTicket ? (
              <form onSubmit={handleVerify2fa} className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="login-2fa-code" className="text-sm font-bold text-ink">
                    Código de seguridad (6 dígitos)
                  </label>
                  <div className="relative">
                    <ShieldCheck size={18} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
                    <input
                      id="login-2fa-code"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      value={twoFactorCode}
                      onChange={e => setTwoFactorCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="000000"
                      disabled={isLoading}
                      autoComplete="one-time-code"
                      autoFocus
                      className="w-full min-h-12 rounded-2xl border-2 border-line bg-white pl-11 pr-4 py-3 font-mono tracking-widest text-center font-black text-lg text-ink placeholder:text-ink-4 focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-violet-500 transition-all"
                    />
                  </div>
                  <p className="text-xs font-semibold text-ink-2 mt-1 leading-snug">
                    Abre tu aplicación autenticadora (Google o Microsoft Authenticator) e introduce el código numérico temporal.
                  </p>
                </div>

                <Btn type="submit" size="lg" disabled={isLoading || twoFactorCode.length !== 6} className="w-full">
                  {isLoading ? (
                    <><Loader2 size={18} className="animate-spin" /><span>Verificando código…</span></>
                  ) : (
                    <>Verificar y acceder <ArrowRight size={18} /></>
                  )}
                </Btn>

                <Btn
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setMfaTicket(null);
                    setTwoFactorCode("");
                    setErrorMessage(null);
                  }}
                  className="w-full mt-1 !text-xs !text-violet-600 hover:underline"
                >
                  ← Volver a ingresar contraseña
                </Btn>
              </form>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
                <Inp
                  label="Código de usuario"
                  type="text"
                  value={codigoUsuario}
                  onChange={setCodigoUsuario}
                  placeholder="Código de usuario"
                  maxLength={6}
                  autoComplete="username"
                  icon={<UserIcon size={18} aria-hidden="true" />}
                />

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="login-password" className="text-sm font-bold text-ink">Contraseña</label>
                    {onForgotPassword && (
                      <Btn
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onForgotPassword}
                        className="!text-xs !text-violet-600 hover:!text-violet-700 hover:underline"
                      >
                        ¿Olvidaste tu contraseña?
                      </Btn>
                    )}
                  </div>
                  <Inp
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={setPassword}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    icon={<Lock size={18} aria-hidden="true" />}
                  />
                </div>

                <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-ink-2 cursor-pointer select-none min-h-11">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={() => setRemember(r => !r)}
                    className="w-4 h-4 rounded border-line accent-violet-600"
                  />
                  <span>Recordarme</span>
                </label>

                <Btn type="submit" size="lg" disabled={isLoading} className="w-full">
                  {isLoading ? (
                    <><Loader2 size={18} className="animate-spin" /><span>Iniciando sesión…</span></>
                  ) : (
                    <>Iniciar sesión <ArrowRight size={18} /></>
                  )}
                </Btn>
              </form>
            )}

            {!mfaTicket && (
              <div className="mt-5 space-y-1.5 text-xs sm:text-sm text-ink-2 font-medium text-center">
                <p>
                  ¿Aún no tienes contraseña?{" "}
                  <Link className="underline font-bold text-violet-600 hover:text-violet-700" to="/crear-contrasena">
                    Pedir enlace de activación
                  </Link>
                </p>
                <p>
                  ¿No llegó el correo?{" "}
                  <a
                    className="underline font-bold text-violet-600 hover:text-violet-700"
                    href={getAshaKidsWhatsAppUrl("Hola AshaKids, no recibí el correo con mi enlace de activación.")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Escríbenos por WhatsApp
                  </a>
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
};
