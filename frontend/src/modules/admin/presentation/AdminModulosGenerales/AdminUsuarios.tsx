import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Eye, Search, X, Pencil, UserCheck, UserX } from "lucide-react";
import { B } from "@/shared/presentation/theme/brand/B";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Av } from "@/shared/presentation/components/common/Av";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";
import { usersService } from "@/modules/clinica/infrastructure/clinicalService";
import { useRemote, useWrite } from "@/shared/application/hooks/useRemoteData";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import { StateView, getRemoteState } from "@/shared/presentation/components/common/StateView";
import { useAuth } from "@/modules/auth/application/useAuth";
import { UserEditor } from "./UserEditor";
import type { Account } from "@/modules/clinica/domain/clinical";

const FOCUSABLE_DIALOG_SELECTOR = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

function keepFocusInsideDialog(event: KeyboardEvent, dialog: HTMLElement) {
  if (event.key !== "Tab") return;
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
}

export function AdminUsuarios() {
  type UserRecord = { id: number; name: string; code: string; role: string; email: string; status: string; date: string; };

  const { user: currentUser } = useAuth();
  const [offset, setOffset] = useState(0);
  const [editing, setEditing] = useState<Account | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("todos");
  const [viewingUser, setViewingUser] = useState<UserRecord | null>(null);
  const [confirmingStatus, setConfirmingStatus] = useState<UserRecord | null>(null);
  const isViewingUser = viewingUser !== null;
  const isConfirmingStatus = confirmingStatus !== null;
  const userDetailsDialogRef = useRef<HTMLDivElement>(null);
  const userDetailsCloseRef = useRef<HTMLButtonElement>(null);
  const viewingOpenedAtRef = useRef(0);
  const statusDialogRef = useRef<HTMLDivElement>(null);
  const statusCancelRef = useRef<HTMLButtonElement>(null);
  const statusDialogOriginRef = useRef<HTMLElement | null>(null);
  const list = useRemote(["users", search, roleFilter, offset], signal => usersService.list({ q: search, rol: roleFilter === "todos" ? undefined : roleFilter.toUpperCase(), offset }, signal));
  const users: UserRecord[] = (list.data?.items ?? []).map(u => ({ id: u.id_usuario, name: `${u.nombres} ${u.apellidos}`, code: u.codigo_usuario, role: u.roles[0]?.toLowerCase() ?? "", email: u.email, status: u.activo ? "activo" : "inactivo", date: "—" }));
  const toggle = useWrite((id: number) => usersService.edit(id, { activo: !list.data?.items.find(u => u.id_usuario === id)?.activo }));
  const detail = useRemote(["user", viewingUser?.id], signal => usersService.get(viewingUser!.id, signal), !!viewingUser);

  useEffect(() => {
    if (!isViewingUser) return;
    viewingOpenedAtRef.current = Date.now();
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    userDetailsCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setViewingUser(null);
        return;
      }
      if (userDetailsDialogRef.current) keepFocusInsideDialog(event, userDetailsDialogRef.current);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [isViewingUser]);

  useEffect(() => {
    if (!isConfirmingStatus) return;
    const previousFocus = statusDialogOriginRef.current ?? (document.activeElement as HTMLElement | null);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    statusCancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setConfirmingStatus(null);
        return;
      }
      if (statusDialogRef.current) keepFocusInsideDialog(event, statusDialogRef.current);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
      statusDialogOriginRef.current = null;
    };
  }, [isConfirmingStatus]);

  const PAGE_SIZE = 20;
  const total = list.data?.total ?? 0;
  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const roleLabel: Record<string, string> = {
    padre: "Familia",
    terapeuta: "Terapeuta",
    admin: "Administración",
    soporte_tecnico: "Soporte Técnico",
  };
  const clearFilters = () => { setSearch(""); setRoleFilter("todos"); setOffset(0); };
  const listState = getRemoteState(list, {
    onRetry: () => void list.refetch(),
    errorMessage: "No pudimos cargar los usuarios. Intenta nuevamente.",
    empty: { title: "Aún no hay usuarios", description: "Las cuentas creadas desde Gestión de cuentas aparecerán aquí." },
    isEmpty: data => data.items.length === 0,
    filtered: search.trim().length > 0 || roleFilter !== "todos",
    onClearFilters: clearFilters,
  });
  const roleColor: Record<string, "violet" | "teal" | "orange"> = { padre: "violet", terapeuta: "teal", admin: "orange", soporte_tecnico: "teal" };
  const roleAvColor: Record<string, string> = { padre: B.violet, terapeuta: B.teal, admin: B.orange, soporte_tecnico: B.teal };

  const isOwnAccount = (user: UserRecord) =>
    (currentUser?.id_usuario != null && currentUser.id_usuario === user.id) ||
    (!!currentUser?.codigo_usuario && currentUser.codigo_usuario === user.code);

  const openView = (u: UserRecord) => {
    setEditing(null);
    setViewingUser(u);
  };
  const changeStatus = (user: UserRecord, trigger: HTMLElement) => {
    if (isOwnAccount(user) && user.status === "activo") return;
    statusDialogOriginRef.current = trigger;
    setConfirmingStatus(user);
  };
  const triggerEdit = (id: number) => {
    setViewingUser(null);
    setEditing(list.data?.items.find(u => u.id_usuario === id) ?? null);
  };

  return (
    <PageShell>
      <RemoteFeedback error={toggle.error} />
      {editing && <UserEditor user={editing} close={() => setEditing(null)} />}
      {/* ── Modal ver usuario (solo lectura) ── */}
      {!editing && viewingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-ink/45 backdrop-blur-sm"
            onClick={() => {
              if (Date.now() - viewingOpenedAtRef.current >= 400) setViewingUser(null);
            }}
          />
          <div ref={userDetailsDialogRef} role="dialog" aria-modal="true" aria-labelledby="view-user-title" tabIndex={-1} className="relative asha-card w-[calc(100vw-2rem)] max-w-md max-h-[85vh] flex flex-col overflow-hidden outline-none">
            <div className="flex items-center justify-between px-6 py-5 border-b border-line flex-shrink-0">
              <h2 id="view-user-title" className="font-display font-semibold text-ink text-lg">Detalles del usuario</h2>
              <button ref={userDetailsCloseRef} type="button" aria-label="Cerrar" onClick={() => setViewingUser(null)} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-2xl hover:bg-violet-50 text-ink-3 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 flex flex-col gap-4 overflow-y-auto flex-1"><RemoteFeedback pending={detail.isPending} error={detail.error} retry={() => void detail.refetch()} />
              {([
                { label: "Usuario", value: viewingUser.name },
                { label: "Código", value: viewingUser.code },
                { label: "Rol", value: roleLabel[viewingUser.role] ?? viewingUser.role },
                { label: "Correo electrónico", value: viewingUser.email },
                { label: "Estado", value: viewingUser.status === "activo" ? "Activa" : "Inactiva" },
                { label: "Fecha de registro", value: viewingUser.date },
              ] as { label: string; value: string }[]).map(f => (
                <div key={f.label}>
                  <label className="text-xs font-bold text-ink-3 mb-1.5 block">{f.label}</label>
                  <div className="w-full px-4 py-3 rounded-2xl border border-line text-sm font-medium bg-violet-50 text-ink">
                    {f.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {confirmingStatus && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setConfirmingStatus(null); }}>
          <div
            ref={statusDialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="user-status-confirm-title"
            aria-describedby="user-status-confirm-description"
            tabIndex={-1}
            className="asha-card w-full max-w-md overflow-hidden outline-none"
          >
            <div className="border-b border-line px-6 py-5">
              <h2 id="user-status-confirm-title" className="font-display text-lg font-semibold text-ink">
                {confirmingStatus.status === "activo" ? "Desactivar cuenta" : "Activar cuenta"}
              </h2>
              <p id="user-status-confirm-description" className="mt-2 text-sm leading-relaxed text-ink-2">
                {confirmingStatus.status === "activo"
                  ? `¿Desactivar la cuenta de ${confirmingStatus.name}? Se cerrarán sus sesiones abiertas y no podrá ingresar hasta que vuelvas a activarla. No se borra ningún dato.`
                  : `¿Activar la cuenta de ${confirmingStatus.name}? Podrá ingresar nuevamente a la plataforma.`}
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2 px-6 py-4">
              <button
                ref={statusCancelRef}
                type="button"
                onClick={() => setConfirmingStatus(null)}
                className="min-h-11 rounded-2xl border-2 border-line-strong bg-surface px-4 py-2 text-sm font-extrabold text-ink-2 hover:bg-violet-50 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={toggle.isPending}
                onClick={() => {
                  if (confirmingStatus) void toggle.submit(confirmingStatus.id);
                  setConfirmingStatus(null);
                }}
                className={`min-h-11 rounded-2xl px-4 py-2 text-sm font-extrabold text-white cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${confirmingStatus.status === "activo" ? "bg-danger hover:bg-danger-ink" : "bg-ok hover:bg-ok-ink"}`}
              >
                {confirmingStatus.status === "activo" ? "Desactivar cuenta" : "Activar cuenta"}
              </button>
            </div>
          </div>
        </div>
      )}

      <PageHeader
        title="Roles y acceso"
        meta={<Bdg color="violet">{list.data?.total ?? "—"} usuarios en la plataforma</Bdg>}
        description="Consulta las cuentas y actualiza sus datos o estado. Para crear familias, terapeutas o cuentas de Soporte Técnico, ve a Gestión de cuentas."
        actions={
          <Link to="/admin/cuentas" className="inline-flex min-h-11 items-center px-5 py-2.5 rounded-2xl bg-violet-600 hover:bg-violet-700 font-extrabold text-white asha-press asha-press-violet">
            Ir a Gestión de cuentas
          </Link>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-4" />
          <input placeholder="Buscar por nombre o código…" value={search} onChange={e => { setSearch(e.target.value); setOffset(0); }}
            className="w-full min-h-11 pl-10 pr-4 py-2 rounded-2xl border-2 border-line text-sm bg-white text-ink placeholder:text-ink-4 focus:outline-none focus:ring-4 focus:ring-violet-100 focus:border-violet-500 font-medium" />
        </div>
        <select aria-label="Filtrar por rol" value={roleFilter} onChange={e => { setRoleFilter(e.target.value); setOffset(0); }}
          className="min-h-11 px-4 py-2 rounded-2xl border-2 border-line text-sm bg-white focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-100 focus-visible:border-violet-500 font-bold text-ink">
          <option value="todos">Todos los roles</option>
          <option value="padre">Familias</option>
          <option value="terapeuta">Terapeutas</option>
          <option value="soporte_tecnico">Soporte Técnico</option>
          <option value="admin">Administradores</option>
        </select>
      </div>
      {listState ? <StateView {...listState} /> : <Crd className="overflow-hidden">
        <div className="divide-y divide-line sm:hidden">
          {users.map(user => {
            const own = isOwnAccount(user);
            return (
            <article key={user.id} className="space-y-3 p-4">
              <div className="flex items-center gap-3">
                <Av initials={user.name.split(" ").map((w: string) => w[0]).join("").slice(0, 2)} color={roleAvColor[user.role] || B.textMid} size="sm" />
                <div className="min-w-0"><p className="break-words text-sm font-extrabold text-ink">{user.name}</p><p className="break-all font-mono text-sm text-ink-3">{user.code}</p></div>
              </div>
              <div className="flex flex-wrap gap-2"><Bdg color={roleColor[user.role] || "gray"}>{roleLabel[user.role] ?? user.role}</Bdg><Bdg color={user.status === "activo" ? "green" : "red"}>{user.status === "activo" ? "Activa" : "Inactiva"}</Bdg></div>
              <div className="flex flex-wrap items-center gap-1">
                <button type="button" onClick={() => openView(user)} aria-label={`Ver usuario ${user.name}`} title="Ver usuario" className="min-h-11 min-w-11 inline-flex items-center justify-center hover:bg-violet-50 rounded-2xl text-ink-3 hover:text-violet-600 cursor-pointer"><Eye size={16} /></button>
                <button type="button" onClick={() => triggerEdit(user.id)} aria-label={`Editar datos de ${user.name}`} title="Editar datos" className="min-h-11 min-w-11 inline-flex items-center justify-center hover:bg-orange-50 rounded-2xl text-ink-3 hover:text-orange-500 cursor-pointer"><Pencil size={16} /></button>
                {own && user.status === "activo" ? (
                  <span className="px-2 text-xs font-bold text-ink-3">No puedes desactivar tu cuenta</span>
                ) : (
                  <button type="button" onClick={(event) => changeStatus(user, event.currentTarget)} disabled={toggle.isPending} aria-label={`${user.status === "activo" ? "Desactivar" : "Activar"} la cuenta de ${user.name}`} className={`min-h-11 inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 text-xs font-extrabold disabled:opacity-50 cursor-pointer ${user.status === "activo" ? "text-ink-2 hover:bg-warn-soft hover:text-warn-ink" : "text-ok-ink hover:bg-ok-soft"}`}>{user.status === "activo" ? <UserX size={14} /> : <UserCheck size={14} />}{user.status === "activo" ? "Desactivar" : "Activar"}</button>
                )}
              </div>
            </article>
            );
          })}
        </div>
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full">
            <thead>
              <tr className="border-b border-line bg-surface-2">
                {["Usuario", "Código", "Rol", "Email", "Estado", "Desde", ""].map(h => (
                  <th key={h} className="text-left text-xs font-bold text-ink-3 px-4 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map(user => {
                const own = isOwnAccount(user);
                return (
                <tr key={user.id} className="h-14 hover:bg-violet-50 transition-colors">
                  <td className="px-4 py-2 max-w-[220px]">
                    <div className="flex items-center gap-3 min-w-0">
                      <Av initials={user.name.split(" ").map((w: string) => w[0]).join("").slice(0, 2)} color={roleAvColor[user.role] || B.textMid} size="sm" />
                      <span className="text-sm font-extrabold text-ink truncate">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2 font-mono text-sm font-bold text-ink-3 whitespace-nowrap">{user.code}</td>
                  <td className="px-4 py-2 whitespace-nowrap"><Bdg color={roleColor[user.role] || "gray"}>{roleLabel[user.role] ?? user.role}</Bdg></td>
                  <td className="px-4 py-2 text-sm text-ink-3 font-medium max-w-[220px] truncate">{user.email}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <Bdg color={user.status === "activo" ? "green" : "red"}>
                      {user.status === "activo" ? "Activa" : "Inactiva"}
                    </Bdg>
                  </td>
                  <td className="px-4 py-2 text-sm text-ink-3 font-medium whitespace-nowrap">{user.date}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => openView(user)} aria-label={`Ver usuario ${user.name}`} title="Ver usuario"
                        className="min-h-11 min-w-11 inline-flex items-center justify-center hover:bg-violet-50 rounded-2xl text-ink-3 hover:text-violet-600 transition-colors cursor-pointer"><Eye size={14} /></button>
                      <button type="button" onClick={() => triggerEdit(user.id)} aria-label={`Editar datos de ${user.name}`} className="min-h-11 min-w-11 inline-flex items-center justify-center hover:bg-orange-50 rounded-2xl text-ink-3 hover:text-orange-500 transition-colors cursor-pointer" title="Editar datos"><Pencil size={14} /></button>
                      {own && user.status === "activo" ? (
                        <span className="px-2 text-xs font-bold text-ink-3">No puedes desactivar tu cuenta</span>
                      ) : (
                        <button type="button" onClick={(event) => changeStatus(user, event.currentTarget)} disabled={toggle.isPending} aria-label={`${user.status === "activo" ? "Desactivar" : "Activar"} la cuenta de ${user.name}`}
                          className={`min-h-11 inline-flex items-center justify-center gap-1.5 rounded-2xl px-3 text-xs font-extrabold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${user.status === "activo" ? "text-ink-2 hover:bg-warn-soft hover:text-warn-ink" : "text-ok-ink hover:bg-ok-soft"}`}>
                          {user.status === "activo" ? <UserX size={14} /> : <UserCheck size={14} />}{user.status === "activo" ? "Desactivar" : "Activar"}</button>
                      )}
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-line flex items-center justify-between text-sm flex-wrap gap-2">
          <span className="text-ink-3 font-medium">Mostrando {offset + 1}–{offset + users.length} de {total} usuarios</span>
          <div className="flex items-center gap-1.5">
            <button disabled={offset === 0} onClick={() => setOffset(value => Math.max(0, value - PAGE_SIZE))}
              className="min-h-11 px-4 py-2 rounded-2xl text-sm font-extrabold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed bg-white text-ink-2 border-2 border-line-strong hover:bg-violet-50 asha-press asha-press-light">Anterior</button>
            <span className="px-3 text-sm font-bold text-ink-2" aria-live="polite">Página {page} de {pages}</span>
            <button disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset(value => value + PAGE_SIZE)}
              className="min-h-11 px-4 py-2 rounded-2xl text-sm font-extrabold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed bg-white text-ink-2 border-2 border-line-strong hover:bg-violet-50 asha-press asha-press-light">Siguiente</button>
          </div>
        </div>
      </Crd>}
    </PageShell>
  );
}
