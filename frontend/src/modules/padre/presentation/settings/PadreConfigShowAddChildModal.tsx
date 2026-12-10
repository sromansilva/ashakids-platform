import { useState } from "react";
import { createPortal } from "react-dom";
import { patientsService } from "@/modules/clinica/infrastructure/clinicalService";
import { useWrite } from "@/shared/application/hooks/useRemoteData";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import type { usePadreConfig } from "@/modules/padre/presentation/settings/usePadreConfig";
import { Plus, X, Check } from "lucide-react";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Inp } from "@/shared/presentation/components/common/Inp";
import { PACIENTE_AVATARES } from "@/core/config/avatars";

type Props = Pick<ReturnType<typeof usePadreConfig>, "setShowAddChildModal" | "setNewCN" | "setNewBirth" | "setNewAvatar" | "newAvatar" | "avatarOptions" | "newCN" | "newBirth" | "setNewCA" | "newCA" | "setChildList" | "showToast">;
export function PadreConfigShowAddChildModal({ setShowAddChildModal, setNewCN, setNewBirth, setNewAvatar, newAvatar, avatarOptions: _avatarOptions, newCN, newBirth, setNewCA, newCA, setChildList, showToast }: Props) {
const [surname, setSurname] = useState(""); const [sex, setSex] = useState("Masculino");
const save = useWrite(async () => {
  const created = await patientsService.create({
    nombres_paciente: newCN,
    apellidos_paciente: surname,
    fecha_nacimiento: newBirth,
    sexo: sex || "Masculino",
    avatar_nombre: newAvatar || "zorro",
  });
  if (created && typeof created === 'object' && 'id_paciente' in created) {
    try {
      localStorage.setItem(`ashakids:pending-first-intro:${created.id_paciente}`, 'true');
    } catch { /* storage not available */ }
  }
  return created;
}, () => {
  setChildList(); setShowAddChildModal(false); setNewCN(""); setNewBirth(""); setNewAvatar("zorro"); setNewCA(""); showToast("Hijo registrado en el servidor");
});
return createPortal(<div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
            onClick={() => setShowAddChildModal(false)}
          />
          <Crd className="relative w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col">
            <div role="dialog" aria-modal="true" aria-label="Añadir hijo" className="flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-5 border-b border-line flex-shrink-0">
              <h2 className="font-display font-semibold text-ink text-xl">
                Añadir hijo
              </h2>
              <button
                onClick={() => {
                  setShowAddChildModal(false);
                  setNewCN("");
                  setNewBirth("");
                  setNewAvatar("zorro");
                }}
                aria-label="Cerrar formulario de hijo"
                className="min-w-11 min-h-11 flex items-center justify-center p-2 rounded-xl hover:bg-violet-50 text-ink-2 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto flex-1 p-6 flex flex-col gap-5">
              {/* Avatar Selector */}
              <div>
                <label className="block text-sm font-bold text-ink mb-2">
                  Avatar del hijo
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {PACIENTE_AVATARES.map((av) => {
                    const isSelected = (newAvatar || "zorro") === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setNewAvatar(av.id)}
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
                        <span className={`text-[11px] font-bold truncate max-w-full ${isSelected ? "text-violet-700" : "text-ink-3"}`}>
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

              {/* Name */}
              <Inp
                label="Nombres"
                placeholder="Ej. Lucía"
                value={newCN}
                onChange={setNewCN}
              />
              <Inp label="Apellidos" value={surname} onChange={setSurname} />
              <div>
                <label htmlFor="new-child-sex" className="block text-sm font-bold text-ink mb-2">
                  Sexo
                </label>
                <select
                  id="new-child-sex"
                  value={sex}
                  onChange={(e) => setSex(e.target.value)}
                  className="w-full min-h-12 px-4 py-3 rounded-2xl border-2 border-line text-sm font-medium text-ink focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-violet-500 bg-surface"
                >
                  <option value="Masculino">Masculino</option>
                  <option value="Femenino">Femenino</option>
                </select>
              </div>
              <RemoteFeedback error={save.error} />
              {/* Birth date */}
              <div>
                <label htmlFor="new-child-birthdate" className="block text-sm font-bold text-ink mb-2">
                  Fecha de nacimiento
                </label>
                <input
                  id="new-child-birthdate"
                  type="date"
                  value={newBirth}
                  onChange={(e) => {
                    setNewBirth(e.target.value);
                    if (e.target.value) {
                      const age = Math.floor(
                        (Date.now() -
                          new Date(e.target.value).getTime()) /
                          31557600000,
                      );
                      setNewCA(String(age));
                    }
                  }}
                  max={new Date().toISOString().split("T")[0]}
                  className="w-full min-h-12 px-4 py-3 rounded-2xl border-2 border-line text-sm font-medium text-ink focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-violet-500 bg-surface"
                />
                {newCA && (
                  <p className="mt-1.5 text-xs font-bold text-violet-600">
                    📅 {newCA} años
                  </p>
                )}
              </div>
            </div>
            <div className="px-6 py-4 border-t border-line flex-shrink-0">
              <Btn
                variant="primary"
                className="w-full justify-center"
                disabled={save.isPending || !newCN.trim() || !surname.trim() || !newBirth}
                onClick={() => void save.submit(undefined)}
              >
                <Plus size={14} /> Agregar hijo
              </Btn>
            </div>
            </div>
          </Crd>
        </div>, document.body);
}
