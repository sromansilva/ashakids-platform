import { useEffect, useRef, useState } from 'react';
import {
  X,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  ArrowRightLeft,
  RotateCcw,
  Check,
} from 'lucide-react';
import {
  incidenciasService,
  type IncidenciaAdmin,
  type TerapeutaOption,
} from '@/modules/comunicacion/infrastructure/incidenciasService';
import { IncidentThread, formatIncidentDate } from '@/shared/presentation/components/common/IncidentThread';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { Btn } from '@/shared/presentation/components/common/Btn';

interface AdminIncidentDetailModalProps {
  item: IncidenciaAdmin | null;
  onClose: () => void;
  onUpdateEstado: (id: number, estado: 'EN ATENCIÓN' | 'RESUELTA') => Promise<void>;
  onRedirigir: (
    id: number,
    nuevaArea: 'ADMINISTRACION' | 'SOPORTE_TECNICO' | 'TERAPEUTA',
    idTerapeuta?: number | null
  ) => Promise<void>;
  onRevocar: (id: number) => Promise<void>;
  saving: number | null;
  actionError: string;
}

const ROLE_LABELS: Record<string, string> = {
  PADRE: 'Familia',
  TERAPEUTA: 'Terapeuta',
  ADMIN: 'Administración',
  SOPORTE_TECNICO: 'Soporte técnico',
};
const FOCUSABLE_DIALOG_SELECTOR = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

function keepFocusInsideDialog(event: KeyboardEvent, dialog: HTMLElement) {
  if (event.key !== 'Tab') return;
  const focusable = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE_DIALOG_SELECTOR)]
    .filter((element) => !element.hidden && element.getAttribute('aria-hidden') !== 'true');
  if (!focusable.length) {
    event.preventDefault();
    dialog.focus();
    return;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog || !dialog.contains(document.activeElement))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
    event.preventDefault();
    first.focus();
  }
}

export function AdminIncidentDetailModal({
  item,
  onClose,
  onUpdateEstado,
  onRedirigir,
  onRevocar,
  saving,
  actionError,
}: AdminIncidentDetailModalProps) {
  const [showRedirect, setShowRedirect] = useState(false);
  const [targetArea, setTargetArea] = useState<'ADMINISTRACION' | 'SOPORTE_TECNICO' | 'TERAPEUTA'>('ADMINISTRACION');
  const [targetTerapeutaId, setTargetTerapeutaId] = useState<number | null>(null);
  const [terapeutas, setTerapeutaList] = useState<TerapeutaOption[]>([]);
  const [loadingTerapeutas, setLoadingTerapeutas] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyError, setReplyError] = useState('');
  const [replySuccess, setReplySuccess] = useState('');
  const [threadRefreshKey, setThreadRefreshKey] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const isOpen = item !== null;

  useEffect(() => {
    if (item) {
      setShowRedirect(false);
      setTargetArea(item.area_destino || 'ADMINISTRACION');
      setTargetTerapeutaId(item.id_terapeuta || null);
      setReplyText('');
      setReplyBusy(false);
      setReplyError('');
      setReplySuccess('');
      setThreadRefreshKey(0);
    }
  }, [item]);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeRef.current();
        return;
      }
      if (dialogRef.current) keepFocusInsideDialog(event, dialogRef.current);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (showRedirect && targetArea === 'TERAPEUTA' && terapeutas.length === 0) {
      setLoadingTerapeutas(true);
      incidenciasService
        .terapeutasRelacionados()
        .then((res) => {
          const list = res.disponibles?.length ? res.disponibles : res.previos || [];
          setTerapeutaList(list);
          if (!targetTerapeutaId && list.length > 0) {
            setTargetTerapeutaId(list[0].id_terapeuta);
          }
        })
        .catch(() => setTerapeutaList([]))
        .finally(() => setLoadingTerapeutas(false));
    }
  }, [showRedirect, targetArea, terapeutas.length, targetTerapeutaId]);

  if (!item) return null;

  const isSavingThis = saving === item.id_incidencia;
  const canReplyPublicly = item.rol === 'SOPORTE_TECNICO' && item.area_destino === 'ADMINISTRACION';

  const handleReplySubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = replyText.trim();
    if (replyBusy || !trimmed) return;
    setReplyBusy(true);
    setReplyError('');
    setReplySuccess('');
    try {
      await incidenciasService.responderNota(item.id_incidencia, trimmed);
      setReplyText('');
      setReplySuccess('Respuesta pública enviada.');
      setThreadRefreshKey((current) => current + 1);
    } catch (cause) {
      setReplyError(cause instanceof Error ? cause.message : 'No se pudo enviar la respuesta.');
    } finally {
      setReplyBusy(false);
    }
  };

  // Lógica del límite estricto de 2 días (48 horas) para revocación
  const fechaBase = item.fecha_actualizacion
    ? new Date(item.fecha_actualizacion).getTime()
    : new Date(item.fecha_creacion).getTime();
  const msTranscurridos = Date.now() - fechaBase;
  const dosDiasEnMs = 2 * 24 * 60 * 60 * 1000;
  const puedeRevocar = item.estado === 'RESUELTA' && msTranscurridos <= dosDiasEnMs;
  const diasTranscurridos = Math.floor(msTranscurridos / (24 * 60 * 60 * 1000));

  const handleConfirmRedirect = async () => {
    await onRedirigir(item.id_incidencia, targetArea, targetArea === 'TERAPEUTA' ? targetTerapeutaId : null);
    setShowRedirect(false);
  };

  const getAreaLabel = () => {
    if (item.area_destino === 'SOPORTE_TECNICO') return 'Soporte técnico';
    if (item.area_destino === 'TERAPEUTA') {
      return item.terapeuta_nombre ? `Terapeuta: ${item.terapeuta_nombre}` : 'Terapeuta';
    }
    return 'Administración';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/45 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-incident-modal-title"
        tabIndex={-1}
        className="asha-card w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] outline-none"
      >
        {/* Header Modal */}
        <div className="px-6 py-4 border-b border-line flex items-center justify-between bg-surface-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-black text-violet-600">
                {item.codigo || item.ticket || `INC-${item.id_incidencia}`}
              </span>
              <span className="text-xs text-ink-3 font-bold">·</span>
              <span className="text-xs font-black text-ink-2">{item.tipo}</span>
            </div>
            <h3 id="admin-incident-modal-title" className="font-display text-lg font-semibold text-ink mt-0.5">{item.titulo || item.tipo}</h3>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-11 h-11 rounded-full bg-surface border-2 border-line text-ink-2 hover:text-ink hover:bg-violet-50 flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body Modal */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Status, Priority & Metadata Pills */}
          <div className="flex flex-wrap items-center gap-2.5">
            {item.estado === 'RECIBIDA' && (
              <Bdg color="red">
                <AlertCircle size={13} /> Recibida
              </Bdg>
            )}
            {item.estado === 'EN ATENCIÓN' && (
              <Bdg color="orange">
                <Clock size={13} /> En atención
              </Bdg>
            )}
            {item.estado === 'RESUELTA' && (
              <Bdg color="green">
                <CheckCircle2 size={13} /> Resuelta
              </Bdg>
            )}

            <Bdg color="violet">
              Área: {getAreaLabel()}
            </Bdg>

            <span className="text-xs font-bold text-ink-3 ml-auto">
              Registrado el {formatIncidentDate(item.fecha_creacion)}
            </span>
          </div>

          {/* Información del solicitante y área */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl border border-line bg-surface-2 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                <User size={16} />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold text-ink-3">Reportado por</span>
                <p className="font-extrabold text-ink text-sm">{item.usuario || item.solicitante || 'Usuario'}</p>
                <p className="text-ink-2 font-medium">{(item.rol && ROLE_LABELS[item.rol]) || 'Rol no especificado'}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl border border-line bg-surface-2 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                <FileText size={16} />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold text-ink-3">Destino actual</span>
                <p className="font-extrabold text-ink text-sm">{getAreaLabel()}</p>
                <p className="text-ink-2 font-medium">Asignación vigente</p>
              </div>
            </div>
          </div>

          {/* Solicitud / Descripción */}
          <div className="bg-surface-2 rounded-2xl p-4 border border-line">
            <h4 className="text-xs font-bold text-ink-3 mb-1.5">
              Descripción del reporte:
            </h4>
            <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap font-medium">
              {item.descripcion || 'Sin descripción detallada.'}
            </p>
          </div>

          {/* Panel de Redirección (si se activa) */}
          {showRedirect && (
            <div className="p-4 rounded-2xl border-2 border-violet-300 bg-violet-50 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ArrowRightLeft size={16} className="text-violet-600" />
                  <h4 className="text-xs font-extrabold text-ink">
                    Redirigir reporte a otra área
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRedirect(false)}
                  className="min-h-11 px-3 text-xs font-bold text-ink-2 hover:text-ink cursor-pointer"
                >
                  Cancelar
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="admin-redirect-area" className="block text-xs font-bold text-ink-2 mb-1">Área de destino</label>
                  <select
                    id="admin-redirect-area"
                    value={targetArea}
                    onChange={(e) =>
                      setTargetArea(e.target.value as 'ADMINISTRACION' | 'SOPORTE_TECNICO' | 'TERAPEUTA')
                    }
                    className="w-full min-h-11 bg-surface border-2 border-line rounded-2xl px-3 py-2 text-xs font-bold text-ink outline-none focus:border-violet-500"
                  >
                    <option value="ADMINISTRACION">Administración</option>
                    <option value="SOPORTE_TECNICO">Soporte Técnico</option>
                    <option value="TERAPEUTA">Terapeuta</option>
                  </select>
                </div>

                {targetArea === 'TERAPEUTA' && (
                  <div>
                    <label htmlFor="admin-redirect-terapeuta" className="block text-xs font-bold text-ink-2 mb-1">Seleccionar Terapeuta</label>
                    <select
                      id="admin-redirect-terapeuta"
                      value={targetTerapeutaId || ''}
                      onChange={(e) => setTargetTerapeutaId(e.target.value ? Number(e.target.value) : null)}
                      disabled={loadingTerapeutas}
                      className="w-full min-h-11 bg-surface border-2 border-line rounded-2xl px-3 py-2 text-xs font-bold text-ink outline-none focus:border-violet-500"
                    >
                      {loadingTerapeutas ? (
                        <option value="">Cargando terapeutas…</option>
                      ) : terapeutas.length === 0 ? (
                        <option value="">No hay terapeutas disponibles</option>
                      ) : (
                        terapeutas.map((t) => (
                          <option key={t.id_terapeuta} value={t.id_terapeuta}>
                            {t.nombre} ({t.especialidad})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <Btn type="button" size="md" variant="primary" onClick={handleConfirmRedirect} disabled={isSavingThis || (targetArea === 'TERAPEUTA' && (loadingTerapeutas || !targetTerapeutaId || terapeutas.length === 0))}>
                  <Check size={14} /> Confirmar redirección
                </Btn>
              </div>
            </div>
          )}

          {/* Mensajes / Hilo de notas técnicas */}
          <IncidentThread
            key={`${item.id_incidencia}-${threadRefreshKey}`}
            id={item.id_incidencia}
            load={incidenciasService.notas}
          />

          {/* Compositor de respuesta pública solo para solicitudes de SOPORTE_TECNICO hacia ADMINISTRACION */}
          {canReplyPublicly && (
            <form onSubmit={handleReplySubmit} className="space-y-3 rounded-2xl border-2 border-line bg-surface-2 p-4">
              <div>
                <label htmlFor="admin-incident-public-reply" className="block text-sm font-bold text-ink">
                  Responder a soporte técnico
                </label>
                <textarea
                  id="admin-incident-public-reply"
                  required
                  maxLength={4000}
                  rows={3}
                  value={replyText}
                  disabled={replyBusy}
                  onChange={(e) => {
                    setReplyText(e.target.value);
                    if (replySuccess) setReplySuccess('');
                  }}
                  placeholder="Escribe una respuesta pública para el equipo de soporte técnico…"
                  className="mt-2 block w-full rounded-2xl border-2 border-line bg-surface p-3.5 text-sm text-ink focus:border-violet-500 focus:outline-none"
                />
              </div>
              <p className="text-xs text-ink-2">
                Respuesta pública visible en el seguimiento de la solicitud. Evita datos clínicos o contraseñas.
              </p>
              {replyError && (
                <p role="alert" className="text-xs font-bold text-danger-ink">
                  {replyError}
                </p>
              )}
              {replySuccess && (
                <p role="status" className="text-xs font-bold text-ok-ink">
                  {replySuccess}
                </p>
              )}
              <div className="flex justify-end">
                <Btn type="submit" size="md" variant="primary" disabled={replyBusy || !replyText.trim()}>
                  {replyBusy ? 'Enviando…' : 'Enviar respuesta'}
                </Btn>
              </div>
            </form>
          )}

          {/* Mensaje de error de acción si existiese */}
          {actionError && (
            <div role="alert" className="p-3 rounded-2xl bg-danger-soft border border-danger/30 text-xs font-bold text-danger-ink">
              {actionError}
            </div>
          )}
        </div>

        {/* Footer Modal con Botones de Acción */}
        <div className="px-6 py-4 border-t border-line bg-surface-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Botón Redirigir siempre visible para reasignación */}
            <Btn
              type="button"
              size="md"
              variant="outline"
              disabled={isSavingThis}
              onClick={() => setShowRedirect((v) => !v)}
            >
              <ArrowRightLeft size={14} /> Redirigir
            </Btn>

            {/* Poner en atención */}
            {item.estado === 'RECIBIDA' && (
              <Btn
                type="button"
                size="md"
                variant="cta"
                disabled={isSavingThis}
                onClick={() => onUpdateEstado(item.id_incidencia, 'EN ATENCIÓN')}
              >
                {isSavingThis ? 'Guardando…' : 'Poner en atención'}
              </Btn>
            )}

            {/* Marcar como resuelta */}
            {item.estado !== 'RESUELTA' && (
              <Btn
                type="button"
                size="md"
                variant="primary"
                disabled={isSavingThis}
                onClick={() => onUpdateEstado(item.id_incidencia, 'RESUELTA')}
              >
                {isSavingThis ? 'Guardando…' : 'Marcar como resuelta'}
              </Btn>
            )}

            {/* Revocar estado (para resueltas con límite de 2 días) */}
            {item.estado === 'RESUELTA' && (
              <>
                {puedeRevocar ? (
                  <Btn
                    type="button"
                    size="md"
                    variant="outline"
                    disabled={isSavingThis}
                    onClick={() => onRevocar(item.id_incidencia)}
                  >
                    <RotateCcw size={14} />
                    {isSavingThis ? 'Revocando…' : 'Revocar estado'}
                  </Btn>
                ) : (
                  <span
                    title={`Resuelta hace ${diasTranscurridos} días. El límite máximo para revocar es de 2 días.`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold text-ink-3 bg-surface-2 border border-line cursor-not-allowed select-none"
                  >
                    <RotateCcw size={13} /> Revocación expirada (&gt;2 días)
                  </span>
                )}
              </>
            )}
          </div>

          <Btn
            type="button"
            size="md"
            variant="secondary"
            onClick={onClose}
          >
            Cerrar
          </Btn>
        </div>
      </div>
    </div>
  );
}
