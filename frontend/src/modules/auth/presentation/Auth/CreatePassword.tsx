import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Lock, Mail, AlertCircle } from "lucide-react";
import { AuthShell } from "./AuthShell";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Isotipo } from "@/shared/presentation/components/illustrations/Isotipo";
import { authService } from "@/modules/auth/infrastructure/authService";

export function CreatePassword() {
  const navigate = useNavigate();

  // Lee el token desde query params (?token=...) o hash fragment (#token=...)
  const [token] = useState<string>(() => {
    try {
      const hashToken = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("token");
      if (hashToken) return hashToken;
      const searchToken = new URLSearchParams(window.location.search).get("token");
      if (searchToken) return searchToken;
    } catch {
      // ignore
    }
    return "";
  });

  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmitPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (password !== confirmation) {
      setError("Las contraseñas no coinciden. Por favor verifica.");
      return;
    }
    if (password.length < 12) {
      setError("La contraseña debe tener al menos 12 caracteres.");
      return;
    }

    setBusy(true);
    try {
      const result = await authService.createPassword(token, password);
      setMessage(result.message || "Contraseña creada con éxito.");
      setDone(true);
      setPassword("");
      setConfirmation("");
    } catch (cause: unknown) {
      const msg = cause instanceof Error ? cause.message : "No pudimos crear tu contraseña. Solicita otro enlace.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanCode = code.trim();
    if (!cleanCode) {
      setError("Por favor ingresa tu código de usuario.");
      return;
    }
    setError(null);
    setMessage(null);
    setBusy(true);

    try {
      const result = await authService.resendActivation(cleanCode);
      setMessage(result.message || "Si está pendiente, recibirás un enlace en tu correo.");
    } catch (cause: unknown) {
      const msg = cause instanceof Error ? cause.message : "No pudimos solicitar el enlace. Intenta nuevamente.";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <section className="w-full max-w-md text-ink" aria-labelledby="password-title">
        <button
          type="button"
          className="flex items-center gap-2 mb-8 font-display font-bold focus-visible:outline-violet-700 cursor-pointer"
          onClick={() => navigate("/")}
          aria-label="Volver al inicio de AshaKids"
        >
          <Isotipo size={40} /> AshaKids
        </button>

        <div className="w-14 h-14 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center mb-5">
          <KeyRound size={28} />
        </div>

        <h1 id="password-title" className="font-display text-2xl font-semibold mb-2 text-ink">
          {done ? "¡Contraseña Creada!" : token ? "Crea tu contraseña" : "Solicita un enlace para continuar"}
        </h1>
        <p className="text-sm text-ink-2 leading-relaxed mb-6">
          {done
            ? "Tu nueva contraseña ha sido guardada de forma segura. Ya puedes iniciar sesión con tu código de usuario."
            : token
              ? "Elige una contraseña personal de al menos 12 caracteres. Después inicia sesión con el código que recibiste por correo."
              : "Abre el enlace seguro de activación que recibiste por correo. Si no lo tienes o venció, solicita uno nuevo aquí abajo; si tu cuenta ya está activa, pide un enlace de recuperación."}
        </p>

        {error && (
          <div role="alert" className="mb-5 p-3.5 rounded-2xl bg-danger-soft border-2 border-danger/30 text-danger-ink text-sm flex items-start gap-2 font-medium">
            <AlertCircle className="mt-0.5 shrink-0" size={16} />
            <span>{error}</span>
          </div>
        )}

        {message && !error && (
          <div role="status" className="mb-5 p-3.5 rounded-2xl bg-violet-50 border-2 border-violet-200 text-ink text-sm flex items-start gap-2 font-medium">
            <CheckCircle2 className="mt-0.5 shrink-0 text-violet-600" size={16} />
            <span>{message}</span>
          </div>
        )}

        {/* Flujo cuando se creó exitosamente */}
        {done && (
          <div className="space-y-4">
            <Link to="/login" className="inline-flex items-center justify-center text-center w-full min-h-12 px-7 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-extrabold font-display text-base asha-press asha-press-violet transition-colors">
              Ir al inicio de sesión
            </Link>
            <Link to="/" className="block text-center text-sm font-bold text-violet-600 hover:underline">
              Volver a la página principal
            </Link>
          </div>
        )}

        {/* Flujo con Token activo */}
        {token && !done && (
          <form onSubmit={handleSubmitPassword} className="space-y-4">
            <div>
              <label htmlFor="new-password" className="block text-sm font-bold text-ink mb-1.5">
                Nueva contraseña
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={128}
                  disabled={busy}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-12 pl-10 pr-12 py-3 rounded-2xl border-2 border-line bg-white text-ink placeholder:text-ink-4 focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-violet-500 transition-all text-sm font-medium"
                />
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" size={18} />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-4 hover:text-ink cursor-pointer"
                  aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirm-password" className="block text-sm font-bold text-ink mb-1.5">
                Repite la contraseña
              </label>
              <div className="relative">
                <input
                  id="confirm-password"
                  type={showConfirmation ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={128}
                  disabled={busy}
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-12 pl-10 pr-12 py-3 rounded-2xl border-2 border-line bg-white text-ink placeholder:text-ink-4 focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-violet-500 transition-all text-sm font-medium"
                />
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" size={18} />
                <button
                  type="button"
                  onClick={() => setShowConfirmation((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-4 hover:text-ink cursor-pointer"
                  aria-label={showConfirmation ? "Ocultar contraseña" : "Ver contraseña"}
                >
                  {showConfirmation ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <Btn type="submit" size="lg" className="w-full mt-4" disabled={busy}>
              {busy ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  <span>Guardando…</span>
                </>
              ) : (
                "Crear mi contraseña"
              )}
            </Btn>
          </form>
        )}

        {/* Flujo cuando el enlace expiró o se pide otro enlace */}
        {!done && (
          <div className="mt-8 border-t border-line pt-6 space-y-5">
            <div className="space-y-1">
              <h2 className="font-display font-semibold text-base text-ink">
                ¿No llegó el correo o venció el enlace?
              </h2>
              <p className="text-xs text-ink-2 leading-relaxed">
                Si tu cuenta aún está pendiente de activación, ingresa tu código de usuario para reenviar el enlace.
              </p>
            </div>
            <form onSubmit={handleResend} className="space-y-4">
              <div>
                <label htmlFor="activation-code" className="block text-sm font-bold text-ink mb-1.5">
                  Código de usuario
                </label>
                <input
                  id="activation-code"
                  type="text"
                  autoComplete="username"
                  required
                  maxLength={64}
                  disabled={busy}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="ej. p10001"
                  className="w-full min-h-12 px-4 py-3 rounded-2xl border-2 border-line bg-white text-ink placeholder:text-ink-4 focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-violet-500 transition-all text-sm font-medium"
                />
              </div>

              <Btn type="submit" variant="outline" size="lg" className="w-full" disabled={busy}>
                {busy ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    <span>Solicitando…</span>
                  </>
                ) : (
                  <>
                    <Mail size={18} />
                    <span>Reenviar activación</span>
                  </>
                )}
              </Btn>
            </form>

            <div className="rounded-2xl bg-violet-50 border-2 border-line p-4 space-y-2.5">
              <p className="text-sm font-bold text-ink">
                ¿Olvidaste tu contraseña o venció tu enlace de recuperación?
              </p>
              <p className="text-xs text-ink-2 leading-relaxed">
                Si ya activaste tu cuenta antes, el reenvío de activación no aplica. Solicita un enlace nuevo en la página de recuperación.
              </p>
              <Link
                to="/forgot-password"
                className="inline-flex items-center justify-center w-full sm:w-auto min-h-11 px-4 py-2 rounded-2xl border-2 border-line-strong bg-white text-violet-600 font-bold text-sm hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 transition-colors"
              >
                Solicitar enlace de recuperación
              </Link>
            </div>

            <Link to="/login" className="block mt-4 text-sm font-bold text-violet-600 hover:underline">
              Ir al inicio de sesión
            </Link>
          </div>
        )}
      </section>
    </AuthShell>
  );
}
