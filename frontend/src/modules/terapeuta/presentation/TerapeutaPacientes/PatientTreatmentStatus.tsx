import { useEffect, useState } from 'react';
import { BarChart3, X } from 'lucide-react';
import { readAllPages } from '@/core/api/readAllPages';
import { clinicaService, treatmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import type { Treatment } from '@/modules/clinica/domain/clinical';
import { useRemote, useWrite } from '@/shared/application/hooks/useRemoteData';
import { Btn } from '@/shared/presentation/components/common/Btn';

type Outcome = 'ALTA' | 'ABANDONO';
const outcomeLabels: Record<string, string> = { ACTIVO: 'Plan activo', ALTA: 'Alta terapéutica', ABANDONO: 'Abandono' };

/** Plan profesional vigente; si no hay uno activo, el más reciente. */
export function currentTreatment(treatments: Treatment[]): Treatment | null {
  const professional = treatments.filter((treatment) => treatment.id_sesion_origen);
  return professional.find((treatment) => treatment.estado_tratamiento === 'ACTIVO') ?? professional[0] ?? null;
}

function CloseTreatmentDialog({ treatment, onClose }: { treatment: Treatment; onClose: () => void }) {
  const [outcome, setOutcome] = useState<Outcome>('ALTA');
  const [note, setNote] = useState('');
  const [pendingAppointments, setPendingAppointments] = useState<number | null>(null);
  const close = useWrite(
    (data: { desenlace: Outcome; observacion?: string }) => clinicaService.closeTreatment(treatment.id_tratamiento, data).then((result) => {
      setPendingAppointments(result.citas_futuras_pendientes);
      return result;
    }),
  );
  const done = close.isSuccess;
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/45" />
      <section role="dialog" aria-modal="true" aria-labelledby="close-treatment-title" className="relative z-10 w-full max-w-md space-y-4 rounded-3xl border-2 border-line bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 id="close-treatment-title" className="font-display text-lg font-bold text-ink">Cerrar tratamiento</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-2xl p-1.5 text-ink-2 hover:bg-violet-50 hover:text-ink transition-colors cursor-pointer"><X size={18} /></button>
        </div>
        {done ? (
          <>
            <p role="status" className="text-sm text-ink-2">El tratamiento quedó cerrado ({outcomeLabels[outcome].toLowerCase()}). No puede volver a activarse.</p>
            {!!pendingAppointments && (
              <p role="note" className="rounded-2xl bg-warn-soft p-3 text-sm text-warn-ink">
                Quedan {pendingAppointments} cita(s) futura(s) vinculadas a este plan. Revísalas en la agenda; no se cancelaron automáticamente.
              </p>
            )}
            <div className="flex justify-end"><Btn onClick={onClose}>Entendido</Btn></div>
          </>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              void close.submit({ desenlace: outcome, ...(note.trim() ? { observacion: note.trim() } : {}) });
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
            {close.error && <p role="alert" className="rounded-2xl bg-danger-soft px-3 py-2 text-sm font-semibold text-danger-ink">{close.error.message || 'No se pudo cerrar el tratamiento.'}</p>}
            <div className="flex justify-end gap-2">
              <Btn variant="ghost" disabled={close.isPending} onClick={onClose}>Cancelar</Btn>
              <Btn type="submit" disabled={close.isPending}>{close.isPending ? 'Cerrando…' : 'Confirmar cierre'}</Btn>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

/** Celda del expediente: «Sesión X de N», estado del plan y cierre del tratamiento. */
export function PatientTreatmentStatus({ patientId }: { patientId: number }) {
  const query = useRemote(['treatments', patientId], (signal) => readAllPages((offset) => treatmentsService.list(patientId, { limit: 100, offset }, signal), signal));
  const [closing, setClosing] = useState(false);
  const treatment = query.data ? currentTreatment(query.data) : null;
  const attended = treatment?.sesiones_realizadas ?? 0;
  return (
    <div className="flex items-center gap-3.5">
      <div className="w-12 h-12 rounded-full bg-warn-soft text-warn-ink flex items-center justify-center shrink-0">
        <BarChart3 size={20} />
      </div>
      <div>
        <p className="text-xs font-bold text-ink-2">Plan terapéutico</p>
        {query.isPending && <p className="text-base font-extrabold text-ink mt-0.5">Cargando…</p>}
        {query.error && <p className="text-base font-extrabold text-ink mt-0.5">No disponible</p>}
        {query.isSuccess && !treatment && <p className="text-base font-extrabold text-ink mt-0.5">Sin plan publicado</p>}
        {treatment && (
          <>
            <p className="text-base font-extrabold text-ink mt-0.5">
              {attended}{treatment.sesiones_recomendadas != null ? ` de ${treatment.sesiones_recomendadas}` : ''} {attended === 1 && treatment.sesiones_recomendadas == null ? 'sesión realizada' : 'sesiones realizadas'}
            </p>
            <p className="text-sm font-semibold text-ink-2">{outcomeLabels[treatment.estado_tratamiento] ?? treatment.estado_tratamiento}</p>
            {treatment.estado_tratamiento === 'ACTIVO' && (
              <button type="button" onClick={() => setClosing(true)} className="mt-1 text-xs font-bold text-violet-600 hover:underline cursor-pointer">
                Cerrar tratamiento
              </button>
            )}
          </>
        )}
      </div>
      {closing && treatment && <CloseTreatmentDialog treatment={treatment} onClose={() => setClosing(false)} />}
    </div>
  );
}
