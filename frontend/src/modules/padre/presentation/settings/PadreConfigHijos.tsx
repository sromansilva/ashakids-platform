import type { usePadreConfig } from "@/modules/padre/presentation/settings/usePadreConfig";
import { Plus, Edit, Trash2 } from "lucide-react";
import { B } from "@/shared/presentation/theme/brand/B";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { useFamilyPatients } from "@/modules/padre/application/useFamilyPatients";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";

import { getPacienteAvatarImage } from "@/core/config/avatars";

type Props = Pick<ReturnType<typeof usePadreConfig>, "padrePlan" | "childList" | "setShowPlanUpgradeModal" | "setShowAddChildModal" | "setEditChild" | "setDeleteChild">;
export function PadreConfigHijos({ childList, setShowAddChildModal, setEditChild, setDeleteChild }: Props) {
const { query } = useFamilyPatients();
return (<div className="flex flex-col gap-5">
                <RemoteFeedback pending={query.isPending} error={query.error} retry={() => void query.refetch()} />
                {!query.isPending && !query.error && <>
                <div className="flex items-center justify-between">
                  <h2 className="font-extrabold text-ak-text text-lg">
                    Mis hijos ({childList.length})
                  </h2>
                  <Btn variant="secondary" onClick={() => setShowAddChildModal(true)}>
                    <Plus size={13} /> Añadir hijo
                  </Btn>
                </div>
                {childList.length === 0 ? (
                  <p className="text-base text-ak-text-muted">Sin hijos registrados. Añade un perfil para comenzar.</p>
                ) : (
                  childList.map((k) => (
                    <div
                      key={k.id}
                      className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-4 p-4 rounded-2xl border border-ak-border bg-white"
                    >
                      <img
                        src={getPacienteAvatarImage((k as any).avatar_nombre)}
                        alt={`Avatar de ${k.name}`}
                        className="w-12 h-12 rounded-2xl object-cover flex-shrink-0 border border-ak-border shadow-sm bg-violet-50"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/avatar_paciente/zorro.jpg";
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-extrabold text-ak-text break-words">
                          {k.name} {k.surname}
                        </p>
                        <p className="text-xs text-ak-text-muted font-medium">
                          {k.age} años
                        </p>
                      </div>
                      <div className="col-span-2 flex items-center justify-end gap-2">
                        <span
                          className="text-xs font-bold px-2 py-1 rounded-xl"
                          style={{
                            background: B.successLight,
                            color: B.success,
                          }}
                        >
                          Activo
                        </span>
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
                          className="p-2 rounded-xl hover:bg-red-50 text-red-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
                </>}
              </div>);
}
