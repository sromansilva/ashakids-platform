import { Plus } from "lucide-react";
import { BookingDialog } from "@/shared/presentation/components/common/BookingDialog";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import { usePadreAgenda } from "./usePadreAgenda";
import { PadreAgendaMiAgenda } from "./PadreAgendaMiAgenda";
import { MONTHS } from "./MONTHS";

export function PadreAgenda(props: Parameters<typeof usePadreAgenda>[0]) {
  const agenda = usePadreAgenda(props);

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
            <Btn variant="primary" size="md" onClick={() => agenda.setShowNew(true)}>
              <Plus size={16} aria-hidden="true" />
              <span>Agendar cita</span>
            </Btn>
          </>
        }
      />

      <RemoteFeedback
        pending={agenda.appointmentsQuery.isPending || agenda.patientsQuery.isPending}
        error={agenda.appointmentsQuery.error || agenda.patientsQuery.error || agenda.cancel.error}
        retry={() => {
          void agenda.appointmentsQuery.refetch();
          void agenda.patientsQuery.refetch();
        }}
      />
      {agenda.showNew && (
        <BookingDialog patientId={agenda.patient?.id_paciente} close={() => agenda.setShowNew(false)} />
      )}

      <PadreAgendaMiAgenda {...agenda} />
    </PageShell>
  );
}
