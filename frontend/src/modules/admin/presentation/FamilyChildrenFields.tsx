import { childAge } from './childAge';
import { AccountSelect } from './AccountSelect';
import { Pencil, Plus, Save, Trash2, UserRound } from "lucide-react";
import type { RegistroHijo } from "@/modules/auth/domain/auth";

export const emptyChild = (): RegistroHijo => ({
  nombres_paciente: "",
  apellidos_paciente: "",
  fecha_nacimiento: "",
  sexo: "Masculino",
  edad: undefined,
});

interface FamilyChildrenFieldsProps {
  children: RegistroHijo[];
  /** Legacy controlled API kept for existing form tests and callers. */
  onChange?: (children: RegistroHijo[]) => void;
  draft?: RegistroHijo;
  onDraftChange?: (next: RegistroHijo) => void;
  onSaveChild?: () => void;
  onEditChild?: (index: number) => void;
  onRemoveChild?: (index: number) => void;
  draftError?: string | null;
  disabled: boolean;
}

const inputClass = "mt-1.5 w-full min-h-11 rounded-2xl border-2 border-line bg-white px-3 py-2.5 text-sm font-semibold text-ink outline-none transition focus:border-violet-500 focus:ring-4 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-surface-2";

export function FamilyChildrenFields({ children, onChange, draft, onDraftChange, onSaveChild, onEditChild, onRemoveChild, draftError, disabled }: FamilyChildrenFieldsProps) {
  if (!draft || !onDraftChange || !onSaveChild || !onEditChild || !onRemoveChild) {
    return <LegacyFamilyChildrenFields children={children} onChange={onChange} disabled={disabled} />;
  }
  const draftHasValue = Boolean(draft.nombres_paciente || draft.apellidos_paciente || draft.fecha_nacimiento || draft.edad);

  return (
    <fieldset disabled={disabled} className="mt-2 border-t border-line pt-4">
      <legend className="pt-4 font-black text-ink">Hijos registrados ({children.length})</legend>
      <p className="mb-4 text-sm text-ink-2">Registra un niño por vez. Al guardar su ficha se habilitará un formulario nuevo.</p>

      {children.length > 0 && (
        <div className="mb-5 space-y-2" aria-label="Perfiles de hijos guardados">
          <p className="text-xs font-bold text-violet-700">Perfiles guardados</p>
          {children.map((child, index) => (
            <div key={`${child.nombres_paciente}-${index}`} className="flex flex-col gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700"><UserRound size={18} /></span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-ink">{child.nombres_paciente} {child.apellidos_paciente}</p>
                  <p className="text-xs font-semibold text-ink-2">{childAge(child.fecha_nacimiento)} años · {child.sexo} · Nacimiento {child.fecha_nacimiento}</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <button type="button" onClick={() => onEditChild(index)} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border-2 border-line-strong bg-white px-3 text-xs font-extrabold text-violet-700 transition hover:bg-violet-50 asha-press asha-press-light cursor-pointer"><Pencil size={14} />Editar</button>
                <button type="button" onClick={() => onRemoveChild(index)} aria-label={`Quitar a ${child.nombres_paciente}`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-2xl border-2 border-danger/30 bg-white text-danger-ink transition hover:bg-danger-soft cursor-pointer"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <fieldset className="space-y-3 rounded-3xl border border-line bg-white p-4">
        <legend className="px-1 font-black text-ink">{children.length > 0 ? `Nuevo niño ${children.length + 1}` : "Niño 1"}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-extrabold text-ink-2">Nombres del niño {draftHasValue && "*"}<input required={draftHasValue} maxLength={60} value={draft.nombres_paciente} onChange={(event) => onDraftChange({ ...draft, nombres_paciente: event.target.value })} className={inputClass} placeholder="Ej. Valentina" /></label>
          <label className="text-sm font-extrabold text-ink-2">Apellidos del niño {draftHasValue && "*"}<input required={draftHasValue} maxLength={80} value={draft.apellidos_paciente} onChange={(event) => onDraftChange({ ...draft, apellidos_paciente: event.target.value })} className={inputClass} placeholder="Ej. Pérez" /></label>
          <label className="text-sm font-extrabold text-ink-2">Fecha de nacimiento {draftHasValue && "*"}<input type="date" required={draftHasValue} value={draft.fecha_nacimiento} onChange={(event) => onDraftChange({ ...draft, fecha_nacimiento: event.target.value, edad: childAge(event.target.value) })} className={inputClass} />{draft.fecha_nacimiento && childAge(draft.fecha_nacimiento) != null && <span className="mt-1.5 block text-xs font-medium text-ink-2">{childAge(draft.fecha_nacimiento)} años</span>}</label>
          <label className="text-sm font-extrabold text-ink-2">Sexo {draftHasValue && "*"}<AccountSelect label="Sexo" disabled={disabled} value={draft.sexo} options={["Masculino", "Femenino", "Otro"]} onChange={(sexo) => onDraftChange({ ...draft, sexo })} /></label>
        </div>
        {draftError && <p role="alert" className="rounded-2xl border border-danger/30 bg-danger-soft px-3 py-2 text-xs font-bold text-danger-ink">{draftError}</p>}
        <div className="flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-2">La edad permitida para este registro es de 3 a 12 años.</p>
          <button type="button" onClick={onSaveChild} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-violet-100 px-4 text-sm font-extrabold text-violet-800 transition hover:bg-violet-200 asha-press asha-press-light cursor-pointer"><Save size={16} />Guardar niño</button>
        </div>
      </fieldset>
      <span className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-2xl text-sm font-black text-violet-400 opacity-70"><Plus size={16} />Se abrirá otro formulario al guardar</span>
    </fieldset>
  );
}

/**
 * Compatibility view for older consumers. The account modal uses the sequential
 * draft API above; this keeps the original add-another-child contract intact.
 */
function LegacyFamilyChildrenFields({ children, onChange, disabled }: Pick<FamilyChildrenFieldsProps, "children" | "onChange" | "disabled">) {
  const active = children[0] ?? emptyChild();
  const updateActive = (patch: Partial<RegistroHijo>) => {
    onChange?.(children.length ? children.map((child, index) => index === 0 ? { ...child, ...patch } : child) : [{ ...active, ...patch }]);
  };
  const addChild = () => onChange?.([...children, emptyChild()]);

  return (
    <fieldset disabled={disabled} className="mt-2 border-t border-line pt-4">
      <legend className="pt-4 font-black text-ink">Hijos a cargo ({children.length || 1})</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-extrabold text-ink-2">Nombres del niño *<input required value={active.nombres_paciente} onChange={(event) => updateActive({ nombres_paciente: event.target.value })} className={inputClass} /></label>
        <label className="text-sm font-extrabold text-ink-2">Apellidos del niño *<input required value={active.apellidos_paciente} onChange={(event) => updateActive({ apellidos_paciente: event.target.value })} className={inputClass} /></label>
        <label className="text-sm font-extrabold text-ink-2">Fecha de nacimiento *<input required type="date" value={active.fecha_nacimiento} onChange={(event) => updateActive({ fecha_nacimiento: event.target.value, edad: childAge(event.target.value) })} className={inputClass} /></label>
        <label className="text-sm font-extrabold text-ink-2">Sexo *<AccountSelect label="Sexo" disabled={disabled} value={active.sexo} options={["Masculino", "Femenino", "Otro"]} onChange={(sexo) => updateActive({ sexo })} /></label>
      </div>
      <button type="button" onClick={addChild} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-black text-violet-700 cursor-pointer"><Plus size={16} />Añadir otro hijo</button>
    </fieldset>
  );
}
