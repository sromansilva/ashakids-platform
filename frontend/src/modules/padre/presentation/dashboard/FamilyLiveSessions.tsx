import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Mic, Video } from 'lucide-react';
import { useAuth } from '@/modules/auth/application/useAuth';
import { notificationsService } from '@/modules/comunicacion/infrastructure/notificationsService';
import { isMeetingUrl } from '@/shared/presentation/components/common/VirtualMeeting';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';

const actionClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 py-2 text-sm font-extrabold transition';

/**
 * Avisos destacados en la bienvenida: sesión en curso o muestra de voz pedida por el terapeuta.
 * Se alimentan de la bandeja de notificaciones (misma consulta que la campana), así que no
 * consultan citas ni sesiones desde esta pantalla.
 */
export function FamilyLiveSessions() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const inbox = useQuery({
    queryKey: [user?.id_usuario, 'notifications', 0, false],
    queryFn: ({ signal }) => notificationsService.inbox(0, false, signal),
    enabled: !!user,
    refetchInterval: 30000,
  });
  const items = (inbox.error ? [] : inbox.data?.items ?? []).filter((item) =>
    item.id_reserva && item.sesion_en_curso && !item.leida_en &&
    (item.tipo === 'SESION_INICIADA' || item.tipo === 'MUESTRA_SOLICITADA'));
  if (!items.length) return null;
  const sample = items.find((item) => item.tipo === 'MUESTRA_SOLICITADA');
  const live = items.find((item) => item.tipo === 'SESION_INICIADA');
  // Al abrir la acción el aviso se marca como leído para que no siga fijo en la bienvenida.
  const open = (reservationId: number, notificationId?: number) => {
    if (notificationId) {
      void notificationsService.read(notificationId)
        .then(() => queryClient.invalidateQueries({ queryKey: [user?.id_usuario, 'notifications'] }))
        .catch(() => undefined);
    }
    navigate(`/padre/agenda?cita=${reservationId}`);
  };
  return (
    <div className="w-full space-y-3" data-testid="family-session-notice">
      {sample && (
        <Crd tone="violet" className="p-4 sm:p-5">
          <div role="status">
            <p className="text-xs font-extrabold tracking-wide text-violet-700">Tu terapeuta te pidió una muestra</p>
            <h2 className="mt-1 font-display text-lg font-bold text-ink">{sample.titulo}</h2>
            <p className="mt-1 text-sm text-ink-2">{sample.texto}</p>
            <Btn variant="primary" size="md" className="mt-3" onClick={() => open(sample.id_reserva!, sample.id_notificacion)}>
              <Mic size={16} /> Grabar ahora
            </Btn>
          </div>
        </Crd>
      )}
      {live && (
        <Crd tone="violet" className="p-4 sm:p-5">
          <div role="status">
            <p className="text-xs font-extrabold tracking-wide text-violet-700">Sesión en curso</p>
            <h2 className="mt-1 font-display text-lg font-bold text-ink">{live.titulo}</h2>
            <p className="mt-1 text-sm text-ink-2">{live.texto}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {isMeetingUrl(live.meet_url) && (
                <a className={`${actionClass} bg-violet-600 text-white hover:bg-violet-700 asha-press asha-press-violet`} href={live.meet_url!} target="_blank" rel="noopener noreferrer">
                  <Video size={16} /> Entrar a la reunión
                </a>
              )}
              <Btn variant="outline" size="md" onClick={() => open(live.id_reserva!, live.id_notificacion)}>
                Ver la cita
              </Btn>
            </div>
          </div>
        </Crd>
      )}
    </div>
  );
}
