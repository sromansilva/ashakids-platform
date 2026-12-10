import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BarChart3 } from 'lucide-react';
import { readAllPages } from '@/core/api/readAllPages';
import { useAuth } from '@/modules/auth/application/useAuth';
import { clinicaService, treatmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import type { Treatment } from '@/modules/clinica/domain/clinical';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { useRoleProfile } from '@/shared/application/hooks/useRoleProfile';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Modal } from '@/shared/presentation/components/common/Modal';

type Outcome = 'ALTA' | 'ABANDONO';
const outcomeLabels: Record<string, string> = { ACTIVO: 'Plan activo', ALTA: 'Alta terapéutica', ABANDONO: 'Abandono' };

/** Plan profesional vigente; si no hay uno activo, el más reciente. */
export function currentTreatment(treatments: Treatment[]): Treatment | null {
  const professional = treatments.filter((treatment) => treatment.id_sesion_origen);
  return professional.find((treatment) => treatment.estado_tratamiento === 'ACTIVO') ?? professional[0] ?? null;
}

function CloseTreatmentDialog({
  treatment,
  userId,
  onClose,
  onConfirmedClose,
  onRefresh,
}: {
  treatment: Treatment;
  userId?: number;
  onClose: () => void;
  onConfirmedClose: (outcome: Outcome) => void;
  onRefresh: () => Promise<void>;
}) {
  const queryClient = useQueryClient();
  const [outcome, setOutcome] = useState<Outcome>('ALTA');
  const [note, setNote] = useState('');
  const [pendingAppointments, setPendingAppointments] = useState<number | null>(null);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const refreshParent = async () => {
    setIsRefreshing(true);
    setRefreshError(null);
    try {
      await onRefresh();
    } catch (error) {
      setRefreshError(error instanceof Error && error.message ? error.message : 'No se pudo actualizar la ficha.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCloseSubmit = async () => {
    setIsClosing(true);
    setCloseError(null);
    try {
      const result = await clinicaService.closeTreatment(treatment.id_tratamiento, {
        desenlace: outcome,
        ...(note.trim() ? { observacion: note.trim() } : {}),
      });
      setPendingAppointments(result.citas_futuras_pendientes);
      onConfirmedClose(outcome);
      setDone(true);
      if (userId != null) {
        void queryClient.invalidateQueries({ queryKey: [userId], refetchType: 'none' });
      }
      void refreshParent();
    } catch (error) {
      setCloseError(error instanceof Error && error.message ? error.message : 'No se pudo cerrar el tratamiento.');
    } finally {
      setIsClosing(false);
    }
  };
  return (
    <Modal open onClose={onClose} title="Cerrar tratamiento" size="sm">
      <div className="space-y-4">
        {done ? (
          <>
            <p role="status" className="text-sm text-ink-2">El tratamiento quedó cerrado ({outcomeLabels[outcome].toLowerCase()}). No puede volver a activarse.</p>
            {!!pendingAppointments && (
              <p role="note" className="rounded-2xl bg-warn-soft p-3 text-sm text-warn-ink">
                Quedan {pendingAppointments} cita(s) futura(s) vinculadas a este plan. Revísalas en la agenda; no se cancelaron automáticamente.
              </p>
            )}
            {refreshError && (
              <div role="alert" className="rounded-2xl bg-danger-soft p-3 text-sm text-danger-ink space-y-2">
                <p className="font-semibold">No se pudo actualizar la ficha ({refreshError}).</p>
                <button
                  type="button"
                  disabled={isRefreshing}
                  onClick={() => { void refreshParent(); }}
                  className="inline-flex min-h-11 min-w-11 items-center rounded-xl px-2 py-2 text-xs font-bold text-danger-ink underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-100 disabled:opacity-60 cursor-pointer"
                >
                  {isRefreshing ? 'Reintentando…' : 'Reintentar actualización'}
                </button>
              </div>
            )}
            <div className="flex justify-end"><Btn onClick={onClose}>Entendido</Btn></div>
          </>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void handleCloseSubmit();
            }}
          >
            <p className="text-sm text-ink-2">
              Plan «{treatment.nombre_tratamiento}». Al cerrarlo se detienen la práctica asignada y la reserva de nuevas citas del plan. Esta acción no se puede deshacer.
            </p>
            <fieldset className="space-y-2">
              <legend className="text-sm font-bold text-ink">Desenlace</legend>
              {(['ALTA', 'ABANDONO'] as const).map((value) => (
                <label key={value} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2.5 text-sm text-ink-2">
                  <input type="radio" name="desenlace" value={value} checked={outcome === value} onChange={() => setOutcome(value)} />
                  {outcomeLabels[value]}
                </label>
              ))}
            </fieldset>
            <label className="block text-sm font-bold text-ink">
              Observación (opcional)
              <textarea maxLength={2000} rows={3} value={note} onChange={(event) => setNote(event.target.value)} className="mt-1.5 block w-full rounded-2xl border-2 border-line bg-surface px-3 py-2.5 text-sm font-medium text-ink focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-violet-500" />
            </label>
            {closeError && <p role="alert" className="rounded-2xl bg-danger-soft px-3 py-2 text-sm font-semibold text-danger-ink">{closeError}</p>}
            <div className="flex justify-end gap-2">
              <Btn variant="ghost" disabled={isClosing} onClick={onClose}>Cancelar</Btn>
              <Btn type="submit" disabled={isClosing}>{isClosing ? 'Cerrando…' : 'Confirmar cierre'}</Btn>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}

/** Celda del expediente: «Sesión X de N», estado del plan y cierre del tratamiento. */
export function PatientTreatmentStatus({ patientId }: { patientId: number }) {
  const { role, user } = useAuth();
  const profileQuery = useRoleProfile();
  const query = useRemote(['treatments', patientId], (signal) => readAllPages((offset) => treatmentsService.list(patientId, { limit: 100, offset }, signal), signal));
  const [closing, setClosing] = useState(false);
  const [closedOutcome, setClosedOutcome] = useState<{ id: number; outcome: Outcome } | null>(null);
  const treatment = query.data ? currentTreatment(query.data) : null;
  const profileData = profileQuery.data;
  const therapistId =
    profileData && 'perfil_terapeuta' in profileData
      ? profileData.perfil_terapeuta?.id_terapeuta
      : undefined;
  const isOwner =
    role === 'TERAPEUTA' &&
    therapistId != null &&
    treatment?.id_terapeuta != null &&
    therapistId === treatment.id_terapeuta;
  const attended = treatment?.sesiones_realizadas ?? 0;
  const effectiveStatus =
    treatment && closedOutcome && closedOutcome.id === treatment.id_tratamiento && treatment.estado_tratamiento === 'ACTIVO'
      ? closedOutcome.outcome
      : treatment?.estado_tratamiento;
  return (
    <div className="flex items-center gap-3.5">
      <div className="w-12 h-12 rounded-full bg-warn-soft text-warn-ink flex items-center justify-center shrink-0">
        <BarChart3 size={20} />
      </div>
      <div>
        <p className="text-xs font-bold text-ink-2">Plan terapéutico</p>
        {query.isPending && <p className="text-base font-extrabold text-ink mt-0.5">Cargando…</p>}
        {query.isError && (
          <div className="mt-0.5 space-y-1">
            <p role="alert" className="text-base font-extrabold text-danger-ink">
              No se pudo cargar el plan
            </p>
            <button
              type="button"
              disabled={query.isFetching}
              onClick={() => { void query.refetch(); }}
              className="inline-flex min-h-11 min-w-11 items-center rounded-xl px-2 py-2 text-xs font-bold text-violet-600 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-100 disabled:opacity-60 cursor-pointer"
            >
              {query.isFetching ? 'Reintentando…' : 'Reintentar'}
            </button>
          </div>
        )}
        {query.isSuccess && !treatment && <p className="text-base font-extrabold text-ink mt-0.5">Sin plan publicado</p>}
        {treatment && (
          <>
            <p className="text-base font-extrabold text-ink mt-0.5">
              {attended}{treatment.sesiones_recomendadas != null ? ` de ${treatment.sesiones_recomendadas}` : ''} {attended === 1 && treatment.sesiones_recomendadas == null ? 'sesión realizada' : 'sesiones realizadas'}
            </p>
            <p className="text-sm font-semibold text-ink-2">{(effectiveStatus && outcomeLabels[effectiveStatus]) ?? effectiveStatus}</p>
            {effectiveStatus === 'ACTIVO' && (
              isOwner ? (
                <button
                  type="button"
                  onClick={() => setClosing(true)}
                  className="mt-1 inline-flex min-h-11 min-w-11 items-center rounded-xl px-2 py-2 text-xs font-bold text-violet-600 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-100 cursor-pointer"
                >
                  Cerrar tratamiento
                </button>
              ) : (
                <p className="mt-1 text-xs font-medium text-ink-3">
                  {role === 'TERAPEUTA' && profileQuery.isPending
                    ? 'Solo lectura · Verificando permisos…'
                    : treatment.terapeuta_nombre
                      ? `Solo lectura · A cargo de ${treatment.terapeuta_nombre}`
                      : 'Solo lectura · Plan de otro terapeuta'}
                </p>
              )
            )}
          </>
        )}
      </div>
      {closing && treatment && isOwner && (
        <CloseTreatmentDialog
          treatment={treatment}
          userId={user?.id_usuario}
          onClose={() => setClosing(false)}
          onConfirmedClose={(outcome) => setClosedOutcome({ id: treatment.id_tratamiento, outcome })}
          onRefresh={async () => {
            const result = await query.refetch();
            if (result.isError) {
              throw result.error;
            }
          }}
        />
      )}
    </div>
  );
}
