import { patientsService } from "@/modules/clinica/infrastructure/clinicalService";
import { useWrite } from "@/shared/application/hooks/useRemoteData";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import type { usePadreConfig } from "@/modules/padre/presentation/settings/usePadreConfig";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";

type Props = Pick<ReturnType<typeof usePadreConfig>, "setDeleteChild" | "deleteChild" | "setChildList" | "showToast">;
export function PadreConfigDeleteChild({ setDeleteChild, deleteChild, setChildList, showToast }: Props) {
const save = useWrite(() => {
  if (!deleteChild) throw new Error("No hay un perfil seleccionado para dar de baja.");
  return patientsService.deactivate(deleteChild.id);
}, () => { setChildList(); setDeleteChild(null); showToast("Paciente dado de baja; se conserva su historial"); });
if (!deleteChild) return null;
return (<div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
            onClick={() => setDeleteChild(null)}
          />
          <Crd className="relative w-full max-w-sm overflow-hidden">
            <div role="dialog" aria-modal="true" aria-label={`Dar de baja a ${deleteChild.name} ${deleteChild.surname}`} className="p-6">
              <div
                className="w-14 h-14 rounded-2xl bg-danger-soft border border-danger/25 flex items-center justify-center text-2xl mx-auto mb-4"
              >
                ⚠️
              </div>
              <h2 className="font-display font-semibold text-center text-ink text-xl mb-2">
                Dar de baja a {deleteChild.name} {deleteChild.surname}
              </h2>
              <p className="text-sm text-center text-ink-3 font-medium mb-5">
                El perfil dejará de aparecer entre tus hijos activos. Su historial
                se conserva en el sistema. La reactivación requiere soporte del equipo.
              </p>
              <RemoteFeedback error={save.error} /><div className="flex gap-3">
                <Btn
                  variant="secondary"
                  className="flex-1 justify-center"
                  onClick={() => setDeleteChild(null)}
                >
                  Cancelar
                </Btn>
                <Btn
                  variant="danger"
                  className="flex-1 justify-center"
                  disabled={save.isPending} onClick={() => void save.submit(undefined)}
                >
                  Dar de baja
                </Btn>
              </div>
            </div>
          </Crd>
        </div>);
}
