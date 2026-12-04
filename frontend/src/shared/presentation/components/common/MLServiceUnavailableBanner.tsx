import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import { Btn } from './Btn';

interface MLServiceUnavailableBannerProps {
  visible: boolean;
  title?: string;
  message?: string;
  onRetry?: () => void;
  onDismiss?: () => void;
  className?: string;
}

export function MLServiceUnavailableBanner({
  visible,
  title = 'Transcripción no disponible ahora',
  message = 'Puedes seguir la sesión y redactar el reporte a mano.',
  onRetry,
  onDismiss,
  className = '',
}: MLServiceUnavailableBannerProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      className={`rounded-3xl border-2 border-violet-200 bg-violet-50 p-4 ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700">
          <AlertTriangle size={18} />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <h4 className="font-display text-xs font-semibold text-violet-900">
              {title}
            </h4>
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="text-ink-4 hover:text-ink"
                aria-label="Cerrar aviso"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-2">
            {message}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-1 text-[11px] font-bold text-violet-700 border border-violet-100">
              ✓ Atención clínica ininterrumpida
            </span>
            <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-1 text-[11px] font-bold text-ink-2 border border-line">
              ✓ Reporte manual habilitado
            </span>
            {onRetry && <span className="text-xs text-ink-2">Esta acción activará el micrófono.</span>}
            {onRetry && (
              <Btn size="sm" onClick={onRetry}>
                <RefreshCw size={11} /> Grabar otra muestra
              </Btn>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

