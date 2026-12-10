import { patientsService } from "@/modules/clinica/infrastructure/clinicalService";
import { useWrite } from "@/shared/application/hooks/useRemoteData";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import type { usePadreConfig } from "@/modules/padre/presentation/settings/usePadreConfig";
import { X, Check } from "lucide-react";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Inp } from "@/shared/presentation/components/common/Inp";
import { PACIENTE_AVATARES } from "@/core/config/avatars";

type Props = Pick<ReturnType<typeof usePadreConfig>, "setEditChild" | "editChild" | "setChildList" | "showToast">;

function ageFromBirthdate(birthdate: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(birthdate).getTime()) / 31557600000));
}

export function PadreConfigEditChild({ setEditChild, editChild, setChildList, showToast }: Props) {
const save = useWrite(() => {
  if (!editChild) throw new Error("No hay un perfil seleccionado para editar.");
  return patientsService.edit(editChild.id, {
    nombres_paciente: editChild.name,
    apellidos_paciente: editChild.surname,
    fecha_nacimiento: editChild.birthdate,
    sexo: editChild.sex,
    avatar_nombre: editChild.avatar_nombre || "zorro",
  });
}, () => { setChildList(); setEditChild(null); showToast("Cambios guardados en el servidor"); });
if (!editChild) return null;
return (<div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
            onClick={() => setEditChild(null)}
          />
          <Crd className="relative w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col">
            <div role="dialog" aria-modal="true" aria-label={`Editar a ${editChild.name}`} className="flex flex-col max-h-[90vh] min-h-0">
            <div className="flex items-center justify-between px-6 py-5 border-b border-line flex-shrink-0">
              <h2 className="font-display font-semibold text-ink text-xl">
                Editar a {editChild.name}
              </h2>
              <button
                onClick={() => setEditChild(null)}
                className="min-w-11 min-h-11 flex items-center justify-center p-2 rounded-xl hover:bg-violet-50 text-ink-2 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto flex-1 min-h-0 p-6 flex flex-col gap-4">
              {/* Selector de Avatar */}
              <div>
                <label className="block text-sm font-bold text-ink mb-2">
                  Avatar del hijo
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {PACIENTE_AVATARES.map((av) => {
                    const currentAvatar = (editChild.avatar_nombre || "zorro").toLowerCase();
                    const isSelected = currentAvatar === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() =>
                          setEditChild((ec) =>
                            ec ? { ...ec, avatar_nombre: av.id } : null
                          )
                        }
                        className={`group relative flex flex-col items-center p-2 rounded-2xl border-2 transition-colors cursor-pointer ${
                          isSelected
                            ? "border-violet-600 bg-violet-50 asha-press asha-press-violet"
                            : "border-line bg-surface hover:border-violet-300 hover:bg-surface-2"
                        }`}
                        aria-label={`Seleccionar avatar ${av.name}`}
                      >
                        <img
                          src={av.imagePath}
                          alt={av.name}
                          className="w-11 h-11 rounded-xl object-cover mb-1 border border-line"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "/avatar_paciente/zorro.jpg";
                          }}
                        />
                        <span
                          className={`text-[11px] font-bold truncate max-w-full ${
                            isSelected ? "text-violet-700" : "text-ink-3"
                          }`}
                        >
                          {av.name.split(" ")[0]}
                        </span>
                        {isSelected && (
                          <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-violet-600 text-white flex items-center justify-center">
                            <Check size={10} strokeWidth={3} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Inp
                label="Nombre"
                value={editChild.name}
                onChange={(v) =>
                  setEditChild((ec) =>
                    ec ? { ...ec, name: v } : null,
                  )
                }
              />
              <div>
                <label className="block text-sm font-bold text-ink mb-2">
                  Fecha de nacimiento
                </label>
                <input
                  type="date"
                  value={editChild.birthdate || ""}
                  onChange={(e) =>
                    setEditChild((ec) =>
                      ec ? { ...ec, birthdate: e.target.value, age: e.target.value ? ageFromBirthdate(e.target.value) : ec.age } : null
                    )
                  }
                  max={new Date().toISOString().split("T")[0]}
                  className="w-full min-h-12 px-4 py-3 rounded-2xl border-2 border-line text-sm font-medium text-ink focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-violet-500 bg-surface"
                />
                {editChild.birthdate && (
                  <p className="mt-1.5 text-xs font-bold text-violet-600">
                    📅 {ageFromBirthdate(editChild.birthdate)} años
                  </p>
                )}
              </div>
              <Inp label="Apellidos" value={editChild.surname} onChange={surname => setEditChild(c => c ? { ...c, surname } : null)} />
              <Inp label="Sexo" value={editChild.sex} onChange={sex => setEditChild(c => c ? { ...c, sex } : null)} />
            </div>
            <div className="px-6 py-4 border-t border-line flex-shrink-0 bg-surface flex flex-col gap-3">
              <RemoteFeedback error={save.error} />
              <div className="flex gap-3">
                <Btn
                  variant="secondary"
                  className="flex-1 justify-center"
                  onClick={() => setEditChild(null)}
                >
                  Cancelar
                </Btn>
                <Btn
                  variant="primary"
                  className="flex-1 justify-center"
                  disabled={save.isPending} onClick={() => void save.submit(undefined)}
                >
                  Guardar
                </Btn>
              </div>
            </div>
            </div>
          </Crd>
        </div>);
}
