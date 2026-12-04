import { useEffect, useRef, type FormEvent } from 'react';
import { Btn } from '@/shared/presentation/components/common/Btn';

interface Identity { nombres: string; apellidos: string; email: string }
interface Props {
  open: boolean;
  value: Identity;
  onChange: (value: Identity) => void;
  onClose: () => void;
  onCreate: () => void;
  busy: boolean;
  error: string | null;
}
export function AdminSoporteCrearModal({ open, value, onChange, onClose, onCreate, busy, error }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    else if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);
  const submit = (event: FormEvent) => { event.preventDefault(); if (!busy) onCreate(); };
  return <dialog ref={dialog} onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }} aria-labelledby="support-account-title" className="m-auto w-[calc(100%-2rem)] max-w-md asha-card p-6 text-ink backdrop:bg-ink/45">
    <form onSubmit={submit} className="space-y-4">
      <h2 id="support-account-title" className="font-display text-xl font-semibold text-ink">Nueva cuenta de Soporte Técnico</h2>
      <p className="text-sm text-ink-2">Recibirá un enlace temporal para crear su propia contraseña. Su acceso se limita a incidencias técnicas.</p>
      {(['nombres', 'apellidos', 'email'] as const).map((key) => <label key={key} className="block text-sm font-bold text-ink">
        {{ nombres: 'Nombres', apellidos: 'Apellidos', email: 'Correo electrónico' }[key]}
        <input autoFocus={key === 'nombres'} required disabled={busy} type={key === 'email' ? 'email' : 'text'} maxLength={key === 'email' ? 150 : key === 'nombres' ? 60 : 80} value={value[key]} onChange={(event) => onChange({ ...value, [key]: event.target.value })} className="mt-2 w-full min-h-11 rounded-2xl border-2 border-line px-3 py-2.5 text-ink focus:outline-none focus:border-violet-500" />
      </label>)}
      {error && <p role="alert" className="text-sm text-danger-ink">{error}</p>}
      <div className="flex flex-wrap justify-end gap-3">
        <Btn type="button" variant="outline" size="md" disabled={busy} onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" size="md" disabled={busy}>{busy ? 'Creando…' : 'Crear cuenta de soporte'}</Btn>
      </div>
    </form>
  </dialog>;
}
