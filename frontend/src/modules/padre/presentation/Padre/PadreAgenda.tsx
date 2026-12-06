import { Plus } from "lucide-react";
import { BookingDialog } from "@/shared/presentation/components/common/BookingDialog";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import { StateView, remoteErrorMessage } from "@/shared/presentation/components/common/StateView";
import { usePadreAgenda } from "./usePadreAgenda";
import { PadreAgendaMiAgenda } from "./PadreAgendaMiAgenda";
import { MONTHS } from "./MONTHS";

export function PadreAgenda(props: Parameters<typeof usePadreAgenda>[0]) {
  const agenda = usePadreAgenda(props);
  const hasAgendaData =
    agenda.appointmentsQuery.data !== undefined && agenda.patientsQuery.data !== undefined;

  return (
    <PageShell>
      <PageHeader
        title={agenda.showAllFamily || !agenda.childFirstName ? "Agenda de la familia" : `Agenda de ${agenda.childFirstName}`}
        description={`${MONTHS[agenda.month].toLowerCase()} · ${agenda.year}`}
        actions={
          <>
            {agenda.hasMultipleChildren && (
              <Btn
                variant="outline"
                size="md"
                onClick={() => agenda.setShowAllFamily((v) => !v)}
              >
                {agenda.showAllFamily ? `Solo de ${agenda.childFirstName || "este hijo"}` : "Ver citas de toda la familia"}
              </Btn>
            )}
            <Btn
              variant="primary"
              size="md"
              disabled={Boolean(agenda.readError)}
              onClick={() => agenda.setShowNew(true)}
            >
              <Plus size={16} aria-hidden="true" />
              <span>Agendar cita</span>
            </Btn>
          </>
        }
      />

      <RemoteFeedback error={agenda.cancel.error} />
      {hasAgendaData && agenda.readError && (
        <RemoteFeedback error={agenda.readError} retry={agenda.retryRead} />
      )}
      {agenda.showNew && !agenda.readError && (
        <BookingDialog patientId={agenda.patient?.id_paciente} close={() => agenda.setShowNew(false)} />
      )}

      {!hasAgendaData && agenda.readError ? (
        <StateView
          variant="error"
          message={remoteErrorMessage(agenda.readError, "No se pudo cargar la agenda. Intenta nuevamente.")}
          onRetry={agenda.retryRead}
        />
      ) : !hasAgendaData && agenda.isReadLoading ? (
        <StateView variant="loading" text="Cargando agenda…" />
      ) : (
        <PadreAgendaMiAgenda {...agenda} />
      )}
    </PageShell>
  );
}
