import type { usePadreConfig } from "@/modules/padre/presentation/settings/usePadreConfig";
import { Plus, Edit, Trash2 } from "lucide-react";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { useFamilyPatients } from "@/modules/padre/application/useFamilyPatients";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";

import { getPacienteAvatarImage } from "@/core/config/avatars";

type Props = Pick<ReturnType<typeof usePadreConfig>, "padrePlan" | "childList" | "setShowPlanUpgradeModal" | "setShowAddChildModal" | "setEditChild" | "setDeleteChild">;
export function PadreConfigHijos({ childList, setShowAddChildModal, setEditChild, setDeleteChild }: Props) {
const { query } = useFamilyPatients();
return (<div className="flex flex-col gap-5">
                <RemoteFeedback pending={query.isPending} error={query.error} retry={() => void query.refetch()} />
                {!query.isPending && !query.error && <>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display font-semibold text-ink text-xl">
                    Mis hijos ({childList.length})
                  </h2>
                  <Btn variant="secondary" onClick={() => setShowAddChildModal(true)}>
                    <Plus size={13} /> Añadir hijo
                  </Btn>
                </div>
                {childList.length === 0 ? (
                  <p className="text-base text-ink-2">Sin hijos registrados. Añade un perfil para comenzar.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {childList.map((k) => (
                      <Crd
                        key={k.id}
                        className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-4 p-4"
                      >
                        <img
                          src={getPacienteAvatarImage((k as any).avatar_nombre)}
                          alt={`Avatar de ${k.name}`}
                          className="w-12 h-12 rounded-2xl object-cover flex-shrink-0 border-2 border-line bg-violet-50"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "/avatar_paciente/zorro.jpg";
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-extrabold text-ink break-words">
                            {k.name} {k.surname}
                          </p>
                          <p className="text-xs text-ink-3 font-medium">
                            {k.age} años
                          </p>
                        </div>
                        <div className="col-span-2 flex items-center justify-end gap-2">
                          <Bdg color="green">Activo</Bdg>
                          <Btn
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditChild(k)}
                          >
                            <Edit size={12} /> Editar
                          </Btn>
                          <button
                            onClick={() => setDeleteChild(k)}
                            aria-label={`Dar de baja a ${k.name} ${k.surname}`}
                            className="min-w-11 min-h-11 flex items-center justify-center p-2 rounded-xl hover:bg-danger-soft text-danger hover:text-danger-ink transition-colors cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </Crd>
                    ))}
                  </div>
                )}
                </>}
              </div>);
}
