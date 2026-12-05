import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Baby, Loader2, Save, UserCheck, UserMinus } from "lucide-react";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import { useRemote, useWrite } from "@/shared/application/hooks/useRemoteData";
import { patientsService, usersService } from "@/modules/clinica/infrastructure/clinicalService";
import { adminService } from "@/modules/admin/infrastructure/adminService";
import { readAllPages } from "@/core/api/readAllPages";
import type { Patient, PatientData } from "@/modules/clinica/domain/clinical";
import { normalizePatientSex } from "@/shared/domain/types/patientSex";
import { AdminFormDialog, adminFormInputClass, adminFormLabelClass } from "../AdminFormDialog";
import { Btn } from "@/shared/presentation/components/common/Btn";

type PatientStatusAction = "deactivate" | "reactivate";
const FOCUSABLE_DIALOG_SELECTOR = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function PatientEditor({ patient, close }: { patient?: Patient; close: () => void }) {
  const [form, setForm] = useState<PatientData>({ nombres_paciente: patient?.nombres_paciente ?? "", apellidos_paciente: patient?.apellidos_paciente ?? "", fecha_nacimiento: patient?.fecha_nacimiento ?? "", sexo: patient ? normalizePatientSex(patient.sexo) : "Masculino" });
  const [tutor, setTutor] = useState(patient?.id_tutor ?? 0);
  const [confirmingStatus, setConfirmingStatus] = useState<PatientStatusAction | null>(null);
  const isConfirmingStatus = confirmingStatus !== null;
  const confirmDialogRef = useRef<HTMLDivElement>(null);
  const cancelStatusRef = useRef<HTMLButtonElement>(null);
  const statusTriggerRef = useRef<HTMLButtonElement | null>(null);
  const parents = useRemote(["tutors"], signal => readAllPages(offset => usersService.list({ rol: "PADRE", activo: true, limit: 100, offset }, signal), signal), !patient);
  const save = useWrite(() => patient ? patientsService.edit(patient.id_paciente, form) : patientsService.create({ ...form, id_tutor: tutor }), close);
  const deactivate = useWrite(() => patientsService.deactivate(patient!.id_paciente), close);
  const reactivate = useWrite(() => adminService.reactivarHijo(patient!.id_paciente), close);
  const busy = save.isPending || deactivate.isPending || reactivate.isPending;
  const disabled = busy || !form.nombres_paciente.trim() || !form.apellidos_paciente.trim() || !form.fecha_nacimiento || !form.sexo || !tutor;
  const statusError = confirmingStatus === "deactivate" ? deactivate.error : confirmingStatus === "reactivate" ? reactivate.error : null;

  useEffect(() => {
    if (!isConfirmingStatus) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelStatusRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (statusTriggerRef.current?.isConnected) statusTriggerRef.current.focus();
      statusTriggerRef.current = null;
    };
  }, [isConfirmingStatus]);

  useEffect(() => {
    if (isConfirmingStatus && busy) confirmDialogRef.current?.focus();
    else if (isConfirmingStatus && statusError) cancelStatusRef.current?.focus();
  }, [busy, isConfirmingStatus, statusError]);

  const askStatusChange = (action: PatientStatusAction, trigger: HTMLButtonElement) => {
    if (action === "deactivate") deactivate.reset();
    else reactivate.reset();
    statusTriggerRef.current = trigger;
    setConfirmingStatus(action);
  };

  const confirmStatusChange = async () => {
    const action = confirmingStatus;
    if (!action || busy) return;
    if (action === "deactivate") await deactivate.submit(undefined);
    else await reactivate.submit(undefined);
  };

  const handleConfirmationKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (!busy) setConfirmingStatus(null);
      return;
    }
    if (event.key !== "Tab") return;

    // This nested confirmation owns Tab while open so AdminFormDialog cannot move focus behind it.
    event.stopPropagation();
    const dialog = confirmDialogRef.current;
    if (!dialog) {
      event.preventDefault();
      return;
    }
    const focusable = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE_DIALOG_SELECTOR)]
      .filter(element => !element.hidden && element.getAttribute("aria-hidden") !== "true");
    if (!focusable.length) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <AdminFormDialog
      ariaLabelledBy="patient-editor-title"
      eyebrow={patient ? "Pacientes · Edición" : "Pacientes · Nuevo registro"}
      title={patient ? "Perfil del paciente" : "Registrar paciente"}
      subtitle={patient ? "Actualiza los datos personales del paciente." : "Asocia el nuevo paciente con un representante registrado."}
      icon={Baby}
      onClose={close}
      maxWidth="max-w-4xl"
      footer={<>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Btn type="button" variant="outline" size="md" onClick={close} disabled={busy}>Cancelar</Btn>
          {patient?.activo && <Btn type="button" variant="danger" size="md" aria-haspopup="dialog" disabled={busy} onClick={event => askStatusChange("deactivate", event.currentTarget)}><UserMinus size={17} />Dar de baja</Btn>}
          {patient && !patient.activo && <Btn type="button" variant="teal" size="md" aria-haspopup="dialog" disabled={busy} onClick={event => askStatusChange("reactivate", event.currentTarget)}>{reactivate.isPending ? <Loader2 size={17} className="animate-spin" /> : <UserCheck size={17} />}Reactivar paciente</Btn>}
        </div>
        <button form="patient-editor-form" type="submit" disabled={disabled} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-violet-600 px-6 text-sm font-extrabold text-white asha-press asha-press-violet transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:!shadow-none cursor-pointer">{save.isPending ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}Guardar paciente</button>
      </>}
    >
      <div className="space-y-5">
        <form id="patient-editor-form" onSubmit={event => { event.preventDefault(); void save.submit(undefined); }} className="space-y-5">
          <div><h3 className="font-display text-xl font-semibold text-ink">Datos del paciente</h3><p className="mt-1 text-sm font-medium text-ink-2">Completa los campos obligatorios para continuar.</p></div>
          <div className="rounded-3xl border border-line bg-white p-4 sm:p-5">
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
              <label className={adminFormLabelClass}>Nombres *<input required maxLength={60} value={form.nombres_paciente} onChange={event => setForm({ ...form, nombres_paciente: event.target.value })} className={adminFormInputClass} /></label>
              <label className={adminFormLabelClass}>Apellidos *<input required maxLength={80} value={form.apellidos_paciente} onChange={event => setForm({ ...form, apellidos_paciente: event.target.value })} className={adminFormInputClass} /></label>
              <label className={adminFormLabelClass}>Fecha de nacimiento *<input required type="date" value={form.fecha_nacimiento} onChange={event => setForm({ ...form, fecha_nacimiento: event.target.value })} className={adminFormInputClass} /></label>
              <label className={adminFormLabelClass}>Sexo *<select aria-label="Sexo" required value={form.sexo} onChange={event => setForm({ ...form, sexo: event.target.value })} className={adminFormInputClass}><option value="">Seleccionar</option><option value="Masculino">Masculino</option><option value="Femenino">Femenino</option><option value="Otro">Otro</option></select></label>
              {!patient && <label className={`${adminFormLabelClass} sm:col-span-2`}>Representante *<select required value={tutor} onChange={event => setTutor(Number(event.target.value))} className={adminFormInputClass}><option value={0}>Seleccionar tutor</option>{parents.data?.map(parent => <option key={parent.id_usuario} value={parent.id_tutor ?? 0}>{parent.nombres} {parent.apellidos} · {parent.codigo_usuario}</option>)}</select></label>}
            </div>
            {!patient && <RemoteFeedback pending={parents.isPending} error={parents.error} retry={() => void parents.refetch()} />}
          </div>
          <RemoteFeedback error={save.error || deactivate.error || reactivate.error} />
        </form>
      </div>
      {confirmingStatus && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-md"
          onKeyDown={handleConfirmationKeyDown}
          onMouseDown={event => {
            if (!busy && event.target === event.currentTarget) setConfirmingStatus(null);
          }}
        >
          <div
            ref={confirmDialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="patient-status-confirm-title"
            aria-describedby="patient-status-confirm-description"
            aria-busy={busy}
            tabIndex={-1}
            className="asha-card w-full max-w-md overflow-hidden focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-violet-600"
          >
            <div className="flex items-start gap-3 border-b border-line px-5 py-5 sm:px-6">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${confirmingStatus === "deactivate" ? "bg-danger-soft text-danger-ink" : "bg-ok-soft text-ok-ink"}`}>
                {confirmingStatus === "deactivate" ? <UserMinus size={20} aria-hidden="true" /> : <UserCheck size={20} aria-hidden="true" />}
              </span>
              <div className="min-w-0">
                <p className="mb-1 text-xs font-bold text-violet-600">Pacientes · Estado</p>
                <h2 id="patient-status-confirm-title" className="font-display text-lg font-semibold text-ink">
                  {confirmingStatus === "deactivate" ? "Confirmar baja del paciente" : "Confirmar reactivación"}
                </h2>
              </div>
            </div>
            <div className="px-5 py-5 text-sm leading-relaxed text-ink-2 sm:px-6">
              <p id="patient-status-confirm-description">
                {confirmingStatus === "deactivate"
                  ? `¿Dar de baja a ${patient?.nombres_paciente} ${patient?.apellidos_paciente}? Dejará de aparecer entre los pacientes activos. Su expediente e historial se conservarán; esta acción no elimina datos.`
                  : `¿Reactivar a ${patient?.nombres_paciente} ${patient?.apellidos_paciente}? Volverá a aparecer entre los pacientes activos y conservará su historial.`}
              </p>
              <RemoteFeedback error={statusError} />
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              <button
                ref={cancelStatusRef}
                type="button"
                onClick={() => setConfirmingStatus(null)}
                disabled={busy}
                className="min-h-11 rounded-2xl border-2 border-line-strong bg-surface px-4 py-2 text-sm font-extrabold text-ink-2 hover:bg-violet-50 cursor-pointer focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-violet-600"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmStatusChange}
                disabled={busy}
                aria-disabled={busy}
                className={`min-h-11 rounded-2xl px-4 py-2 text-sm font-extrabold text-white focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-violet-600 ${busy ? "cursor-wait opacity-70" : "cursor-pointer"} ${confirmingStatus === "deactivate" ? "bg-danger hover:bg-danger-ink" : "bg-ok hover:bg-ok-ink"}`}
              >
                {busy ? <><Loader2 size={17} className="animate-spin" aria-hidden="true" /> Procesando…</> : confirmingStatus === "deactivate" ? "Confirmar baja" : "Confirmar reactivación"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminFormDialog>
  );
}
