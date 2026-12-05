import { useState } from "react";
import { Loader2, Save, UserPlus } from "lucide-react";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import { useWrite } from "@/shared/application/hooks/useRemoteData";
import { usersService } from "@/modules/clinica/infrastructure/clinicalService";
import type { Account } from "@/modules/clinica/domain/clinical";
import { AdminFormDialog, adminFormInputClass, adminFormLabelClass } from "../AdminFormDialog";
import { Btn } from "@/shared/presentation/components/common/Btn";

type EditableRole = "PADRE" | "TERAPEUTA";
type UserForm = { nombres: string; apellidos: string; email: string; rol: EditableRole };

export function UserEditor({ user, close }: { user?: Account; close: () => void }) {
  const [form, setForm] = useState<UserForm>({
    nombres: user?.nombres ?? "",
    apellidos: user?.apellidos ?? "",
    email: user?.email ?? "",
    rol: user?.roles.includes("TERAPEUTA") ? "TERAPEUTA" : "PADRE",
  });
  const save = useWrite(
    () => user
      ? usersService.edit(user.id_usuario, { nombres: form.nombres, apellidos: form.apellidos, email: form.email })
      : usersService.create({ nombres: form.nombres, apellidos: form.apellidos, email: form.email, rol: form.rol }),
    close,
  );
  const disabled = save.isPending || !form.nombres.trim() || !form.apellidos.trim() || !form.email;

  return (
    <AdminFormDialog
      ariaLabelledBy="user-editor-title"
      eyebrow={user ? "Usuarios · Edición" : "Usuarios · Nueva cuenta"}
      title={user ? "Editar usuario" : "Crear usuario"}
      subtitle={user ? "Actualiza los datos generales de la cuenta." : "Invita a una familia o terapeuta con un enlace seguro de activación."}
      icon={UserPlus}
      onClose={close}
      footer={<>
        <Btn type="button" variant="outline" size="md" onClick={close} disabled={save.isPending}>Cancelar</Btn>
        <button form="user-editor-form" type="submit" disabled={disabled} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-violet-600 px-6 text-sm font-extrabold text-white asha-press asha-press-violet transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:!shadow-none cursor-pointer">{save.isPending ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}Guardar usuario</button>
      </>}
    >
      <form id="user-editor-form" onSubmit={event => { event.preventDefault(); void save.submit(undefined); }} className="space-y-5">
        <div><h3 className="font-display text-xl font-semibold text-ink">Datos del usuario</h3><p className="mt-1 text-sm font-medium text-ink-2">Completa los campos obligatorios para continuar.</p></div>
        <div className="rounded-3xl border border-line bg-white p-4 sm:p-5">
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
            <label className={adminFormLabelClass}>Nombres *<input required maxLength={60} value={form.nombres} onChange={event => setForm({ ...form, nombres: event.target.value })} className={adminFormInputClass} /></label>
            <label className={adminFormLabelClass}>Apellidos *<input required maxLength={80} value={form.apellidos} onChange={event => setForm({ ...form, apellidos: event.target.value })} className={adminFormInputClass} /></label>
            <label className={`${adminFormLabelClass} sm:col-span-2`}>Correo electrónico *<input required type="email" maxLength={150} value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} className={adminFormInputClass} /></label>
            {!user && <label className={`${adminFormLabelClass} sm:col-span-2`}>Tipo de cuenta *<select required value={form.rol} onChange={event => setForm({ ...form, rol: event.target.value as EditableRole })} className={adminFormInputClass}><option value="PADRE">Familia</option><option value="TERAPEUTA">Terapeuta</option></select></label>}
          </div>
          {user && <p className="mt-4 text-sm font-medium text-ink-2">La contraseña se cambia desde el flujo seguro de recuperación de cuenta.</p>}
          {!user && <p className="mt-4 text-sm font-medium text-ink-2">AshaKids generará el código de acceso y enviará el enlace de activación. Las cuentas ADMIN no se crean desde este formulario.</p>}
        </div>
        <RemoteFeedback error={save.error} />
      </form>
    </AdminFormDialog>
  );
}
