import { Link } from "react-router-dom";
import { useAuth } from "@/modules/auth/application/useAuth";
import { Btn } from "@/shared/presentation/components/common/Btn";

export function AccountActivation() {
  const { user, logout } = useAuth();
  return <main className="min-h-screen bg-canvas px-4 py-10 flex items-center justify-center text-ink">
    <section className="asha-card w-full max-w-lg rounded-3xl p-6 sm:p-10">
      <h1 className="font-display text-2xl font-semibold">Crea tu contraseña personal</h1>
      <p className="mt-3 text-ink-2">Hola, {user?.nombres}. Revisa tu correo y pulsa Crear mi contraseña.</p>
      <p className="mt-2 text-ink-2">Tu código de acceso es <strong className="text-ink">{user?.codigo_usuario}</strong>.</p>
      <Link to="/crear-contrasena" className="block mt-6 underline font-bold text-violet-600 hover:text-violet-700">Solicitar otro enlace</Link>
      <Btn variant="outline" onClick={() => void logout()} className="mt-5">Cerrar sesión</Btn>
    </section>
  </main>;
}
