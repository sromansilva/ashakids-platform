import { Link } from "react-router-dom";
import { loginDestination } from "@/core/router/paths";
import { useAuth } from "@/modules/auth/application/useAuth";
import { Crd } from "@/shared/presentation/components/common/Crd";

export function NotFoundPage() {
  const { user, isAuthenticated } = useAuth();
  const returnPath = isAuthenticated && user ? loginDestination(user.rol) : "/";
  const returnLabel = isAuthenticated && user ? "Ir a mi panel" : "Volver al inicio";

  return (
    <main className="min-h-screen bg-bg flex items-center justify-center px-4 py-10">
      <Crd className="w-full max-w-md p-6 sm:p-8 text-center">
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold bg-violet-50 text-violet-700 border border-line mb-4">
          Error 404
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
          Página no encontrada
        </h1>
        <p className="mt-3 mb-6 text-sm sm:text-base text-ink-2 leading-relaxed">
          La dirección no corresponde a una pantalla de AshaKids.
        </p>
        <Link
          to={returnPath}
          className="inline-flex items-center justify-center gap-1.5 min-h-12 px-7 rounded-2xl font-display font-extrabold text-base bg-violet-600 hover:bg-violet-700 text-white asha-press asha-press-violet transition-colors duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-300 focus-visible:ring-offset-2"
        >
          {returnLabel}
        </Link>
      </Crd>
    </main>
  );
}
