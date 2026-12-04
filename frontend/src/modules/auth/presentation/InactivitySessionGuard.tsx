import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Clock, LogOut, ArrowRight, ShieldAlert } from 'lucide-react';
import { authService } from '@/modules/auth/infrastructure/authService';
import { useAuth } from '@/modules/auth/application/useAuth';
import { Btn } from '@/shared/presentation/components/common/Btn';

// Configuración por defecto: 5 minutos de inactividad (al minuto 4 sale el modal de advertencia durante 60s)
const DEFAULT_TIMEOUT_SEC = 5 * 60;
// Keep-alive al backend con throttle: máximo 1 petición cada 4 minutos si hubo interacción real
const KEEP_ALIVE_INTERVAL_MS = 4 * 60 * 1000;

const ACTIVITY_EVENTS: (keyof DocumentEventMap)[] = [
  'pointerdown',
  'mousemove',
  'mousedown',
  'keydown',
  'touchstart',
  'scroll',
  'click',
];

function isDocumentHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

function getTimeoutSettings() {
  let timeoutSec = DEFAULT_TIMEOUT_SEC;
  if (typeof window !== 'undefined') {
    // Permite definir un tiempo menor en localStorage para pruebas manuales rápidas en desarrollo
    // Ej: localStorage.setItem('ashakids:dev-timeout-sec', '30');
    const override = Number(window.localStorage.getItem('ashakids:dev-timeout-sec'));
    if (override && !isNaN(override) && override >= 5) {
      timeoutSec = override;
    }
  }
  const timeoutMs = timeoutSec * 1000;
  const warningMs = timeoutSec <= 30 ? Math.max(5000, Math.floor(timeoutMs / 2)) : 60 * 1000;
  const warningTriggerMs = timeoutMs - warningMs;
  return { timeoutSec, timeoutMs, warningMs, warningTriggerMs };
}

export const InactivitySessionGuard: React.FC = () => {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [showWarning, setShowWarning] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(60);

  const lastActivityRef = useRef<number>(Date.now());
  const lastHeartbeatRef = useRef<number>(Date.now());
  const isWarningActiveRef = useRef<boolean>(false);
  const isLoggingOutRef = useRef<boolean>(false);

  // Manejador explícito de "¡Sigo aquí!"
  const handleStayActive = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    isWarningActiveRef.current = false;
    setShowWarning(false);
    if (!isDocumentHidden()) {
      lastHeartbeatRef.current = now;
      void authService.getCurrentUser().catch(() => undefined);
    }
    const { warningMs } = getTimeoutSettings();
    setSecondsRemaining(Math.round(warningMs / 1000));
  }, []);

  // Manejador explícito de cierre de sesión manual
  const handleManualLogout = useCallback(async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    isWarningActiveRef.current = false;
    setShowWarning(false);
    try {
      await logout();
    } finally {
      navigate('/login', { replace: true });
    }
  }, [logout, navigate]);

  // Registro de interacción del usuario
  const recordActivity = useCallback(() => {
    // Cuando el modal de advertencia ya está visible, exigimos que el usuario interactúe
    // con el modal (botón "¡Sigo aquí!") para que un leve movimiento de mouse involuntario
    // no cierre el aviso sin que la persona se haya percatado.
    // Tampoco registramos actividad ni enviamos keep-alive si la pestaña está oculta o cerrando sesión.
    if (isWarningActiveRef.current || isLoggingOutRef.current || isDocumentHidden()) return;

    const now = Date.now();
    if (now - lastActivityRef.current > 500) {
      lastActivityRef.current = now;
    }

    if (now - lastHeartbeatRef.current >= KEEP_ALIVE_INTERVAL_MS) {
      lastHeartbeatRef.current = now;
      void authService.getCurrentUser().catch(() => undefined);
    }
  }, []);

  // Escucha de eventos de interacción global en fase capture sobre document
  // para capturar toques, puntero y teclado de los juegos aunque detengan la propagación
  useEffect(() => {
    if (!isAuthenticated) return;

    const onUserInteraction = () => recordActivity();

    for (const eventName of ACTIVITY_EVENTS) {
      document.addEventListener(eventName, onUserInteraction, { capture: true, passive: true });
    }

    return () => {
      for (const eventName of ACTIVITY_EVENTS) {
        document.removeEventListener(eventName, onUserInteraction, { capture: true });
      }
    };
  }, [isAuthenticated, recordActivity]);

  // Temporizador de verificación cada segundo
  useEffect(() => {
    if (!isAuthenticated) {
      isWarningActiveRef.current = false;
      setShowWarning(false);
      return;
    }

    lastActivityRef.current = Date.now();
    lastHeartbeatRef.current = Date.now();
    isWarningActiveRef.current = false;
    isLoggingOutRef.current = false;

    const timer = setInterval(() => {
      const { timeoutMs, warningTriggerMs } = getTimeoutSettings();
      const elapsed = Date.now() - lastActivityRef.current;

      if (elapsed >= timeoutMs) {
        // Tiempo límite alcanzado: cerrar sesión automáticamente
        if (!isLoggingOutRef.current) {
          isLoggingOutRef.current = true;
          isWarningActiveRef.current = false;
          setShowWarning(false);
          clearInterval(timer);
          void logout().finally(() => {
            navigate('/login', {
              replace: true,
              state: {
                inactivityNotice: 'Tu sesión se ha cerrado automáticamente tras 5 minutos de inactividad por tu seguridad.',
              },
            });
          });
        }
      } else if (elapsed >= warningTriggerMs) {
        // En la ventana de advertencia: mostrar modal con cuenta regresiva
        const remaining = Math.max(0, Math.ceil((timeoutMs - elapsed) / 1000));
        setSecondsRemaining(remaining);
        if (!isWarningActiveRef.current) {
          isWarningActiveRef.current = true;
          setShowWarning(true);
        }
      } else {
        if (isWarningActiveRef.current) {
          isWarningActiveRef.current = false;
          setShowWarning(false);
        }
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isAuthenticated, logout, navigate]);

  // Si no está autenticado o estamos en login o no hay advertencia activa, no renderizar
  if (!isAuthenticated || !showWarning || location.pathname === '/login') {
    return null;
  }

  const { warningMs } = getTimeoutSettings();
  const totalWarningSec = Math.max(1, Math.round(warningMs / 1000));
  const progressPercentage = Math.min(100, Math.max(0, (secondsRemaining / totalWarningSec) * 100));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inactivity-modal-title"
      aria-describedby="inactivity-modal-desc"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm"
    >
      <div className="asha-card relative w-full max-w-md rounded-3xl flex flex-col p-6 sm:p-8 text-center">
        {/* Ilustración de Ashi e Ícono */}
        <div className="flex flex-col items-center mb-4">
          <div className="relative">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-violet-100 flex items-center justify-center p-2">
              <img
                src="/illustrations/ashi-hero-v1.png"
                alt="Ashi preguntando si sigues ahí"
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/illustrations/family-ashi-wave-v88.png';
                }}
              />
            </div>
            <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-violet-600 text-white flex items-center justify-center">
              <Clock size={16} />
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warn-soft text-warn-ink border border-warn/30 text-xs font-extrabold mt-3">
            <ShieldAlert size={14} className="text-warn-ink" />
            Inactividad detectada
          </span>
        </div>

        {/* Textos Principales */}
        <h2 id="inactivity-modal-title" className="font-display text-2xl font-semibold text-ink tracking-tight">
          ¿Sigues ahí?
        </h2>

        <p id="inactivity-modal-desc" className="text-sm font-semibold text-ink-2 mt-2 leading-relaxed">
          Por motivos de seguridad y para proteger la información del paciente, tu sesión se cerrará automáticamente en:
        </p>

        {/* Contador y Barra de Progreso */}
        <div className="my-5 p-4 rounded-2xl bg-surface-2 border border-line">
          <div className="flex items-center justify-center gap-2 mb-2">
            <span className="text-3xl font-black text-violet-600 font-display">
              {secondsRemaining}s
            </span>
          </div>
          <div className="w-full bg-line h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-1000 ${
                secondsRemaining <= 15 ? 'bg-danger' : 'bg-violet-600'
              }`}
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <span className="text-xs font-bold text-ink-3 mt-2 block">
            {secondsRemaining <= 15 ? '¡Cierre de sesión inminente!' : 'Haz clic en continuar para seguir trabajando'}
          </span>
        </div>

        {/* Botones de Acción */}
        <div className="flex flex-col sm:flex-row gap-2.5 mt-1">
          <Btn
            type="button"
            onClick={handleStayActive}
            className="flex-1"
          >
            <span>¡Sigo aquí!</span>
            <ArrowRight size={16} />
          </Btn>

          <Btn
            type="button"
            variant="danger"
            onClick={handleManualLogout}
          >
            <LogOut size={16} />
            <span>Cerrar sesión</span>
          </Btn>
        </div>
      </div>
    </div>
  );
};
