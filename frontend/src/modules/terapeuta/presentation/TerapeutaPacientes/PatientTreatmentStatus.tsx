import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { readAllPages } from '@/core/api/readAllPages';
import { clinicaService, treatmentsService } from '@/modules/clinica/infrastructure/clinicalService';
import type { Treatment } from '@/modules/clinica/domain/clinical';
import { useRemote, useWrite } from '@/shared/application/hooks/useRemoteData';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Dialog } from '@/shared/presentation/components/common/Dialog';
import { ErrorState, Skeleton } from '@/shared/presentation/components/common/StateViews';
import { Field } from '@/shared/presentation/components/common/Field';
import { TextArea } from '@/shared/presentation/components/common/FormControls';
import { StatusBadge } from '@/shared/presentation/components/common/StatusBadge';
import { treatmentStatusTone } from '@/shared/presentation/components/common/statusTone';

type Outcome = 'ALTA' | 'ABANDONO';
type PatientTreatmentStatusProps = { patientId: number };

const outcomeLabels: Record<Outcome, string> = {
  ALTA: 'Alta terapéutica',
  ABANDONO: 'Abandono',
};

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
  const requestClose = () => {
    if (!close.isPending) onClose();
  };
  const closeTreatment = () => {
    void close.submit({ desenlace: outcome, ...(note.trim() ? { observacion: note.trim() } : {}) });
  };

  return (
    <Dialog
      open
      onClose={requestClose}
      title="Cerrar tratamiento"
      description={`Plan «${treatment.nombre_tratamiento}». Al cerrarlo se detienen la práctica asignada y la reserva de nuevas citas del plan. Esta acción no se puede deshacer.`}
      size="md"
      dismissible={!close.isPending}
      footer={done ? (
        <Btn onClick={requestClose}>Entendido</Btn>
      ) : (
        <>
          <Btn variant="ghost" disabled={close.isPending} onClick={requestClose}>Cancelar</Btn>
          <Btn onClick={closeTreatment} loading={close.isPending}>
            {close.isPending ? 'Cerrando…' : 'Confirmar cierre'}
          </Btn>
        </>
      )}
    >
      {done ? (
        <div className="space-y-4">
          <p role="status" className="text-ak-body text-ak-text">
            El tratamiento quedó cerrado ({outcomeLabels[outcome].toLowerCase()}). No puede volver a activarse.
          </p>
          {!!pendingAppointments && (
            <p role="note" className="rounded-ak-control border border-ak-warning-border bg-ak-warning-bg p-3 text-ak-body text-ak-warning-fg">
              Quedan <span className="tabular-nums">{pendingAppointments}</span> cita(s) futura(s) vinculadas a este plan.
              Revísalas en la agenda; no se cancelaron automáticamente.
            </p>
          )}
        </div>
      ) : (
        <form
          id="close-treatment-form"
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            closeTreatment();
          }}
        >
          <fieldset className="space-y-2">
            <legend className="mb-2 text-ak-small font-bold text-ak-text">Desenlace</legend>
            {(['ALTA', 'ABANDONO'] as const).map((value) => (
              <label
                key={value}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-ak-control border border-ak-border-subtle bg-ak-surface-card px-3 py-2 text-ak-body text-ak-text"
              >
                <input
                  type="radio"
                  name="desenlace"
                  value={value}
                  checked={outcome === value}
                  onChange={() => setOutcome(value)}
                  className="h-5 w-5 accent-ak-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ak-focus"
                />
                {outcomeLabels[value]}
              </label>
            ))}
          </fieldset>
          <Field label="Observación (opcional)">
            {({ id }) => (
              <TextArea
                id={id}
                maxLength={2000}
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            )}
          </Field>
          {close.error && (
            <ErrorState
              title="No se pudo cerrar el tratamiento"
              description={close.error.message || 'Revisa los datos e inténtalo de nuevo.'}
            />
          )}
        </form>
      )}
    </Dialog>
  );
}

/** Muestra una sola vez el estado y las acciones del plan del paciente abierto. */
export function PatientTreatmentStatus({ patientId }: PatientTreatmentStatusProps) {
  const query = useRemote(['treatments', patientId], (signal) => readAllPages((offset) => treatmentsService.list(patientId, { limit: 100, offset }, signal), signal));
  const [closing, setClosing] = useState(false);
  const treatment = query.data ? currentTreatment(query.data) : null;
  const status = treatmentStatusTone(treatment?.estado_tratamiento);

  if (query.isPending) {
    return (
      <div className="min-w-0 space-y-2" role="status" aria-label="Cargando el plan terapéutico">
        <p className="text-ak-small font-bold text-ak-text-2">Plan terapéutico</p>
        <Skeleton width="70%" />
      </div>
    );
  }
  if (query.error) {
    return (
      <ErrorState
        title="No se pudo cargar el plan terapéutico"
        description="Vuelve a intentarlo para revisar el estado del plan."
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );
  }

  return (
    <>
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-ak-small font-bold text-ak-text-2">
          <BarChart3 size={16} aria-hidden="true" />
          Plan terapéutico
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <StatusBadge tone={status.tone} size="sm">{status.label}</StatusBadge>
          {treatment && (
            <span className="text-ak-small text-ak-text-2">
              Sesión <span className="tabular-nums">{treatment.sesiones_realizadas ?? 0}</span>
              {treatment.sesiones_recomendadas != null && (
                <> de <span className="tabular-nums">{treatment.sesiones_recomendadas}</span></>
              )}
            </span>
          )}
          {treatment?.estado_tratamiento === 'ACTIVO' && (
            <Btn variant="outline" size="sm" onClick={() => setClosing(true)}>Cerrar tratamiento</Btn>
          )}
        </div>
      </div>
      {closing && treatment && <CloseTreatmentDialog treatment={treatment} onClose={() => setClosing(false)} />}
    </>
  );
}
