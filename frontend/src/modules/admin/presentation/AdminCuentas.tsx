import { useEffect, useState } from "react";
import {
  Plus,
  X,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { View } from "@/shared/domain/types/navigation";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";
import { getRemoteState, StateView } from "@/shared/presentation/components/common/StateView";
import { adminService, type SolicitudBajaItem } from "@/modules/admin/infrastructure/adminService";
import {
  ActualizarCuentaPayload,
  CrearPadrePayload,
  CrearTerapeutaPayload,
  CuentaItem,
  RegistroHijo,
} from "@/modules/auth/domain/auth";
import { PacienteItem } from "@/modules/pacientes/domain/pacientes";
import { ApiError } from "@/core/api/client";
import { AdminCuentasHijosModal } from "./AdminCuentasHijosModal";
import { AdminCuentasCrearModal } from "./AdminCuentasCrearModal";
import { AdminCuentasEditarModal } from "./AdminCuentasEditarModal";
import { AdminCuentasDetalleModal } from "./AdminCuentasDetalleModal";
import { AdminCuentasTable } from "./AdminCuentasTable";
import { AdminCuentasStats } from "./AdminCuentasStats";
import { emptyChild } from "./FamilyChildrenFields";
import { AdminSoporteCrearModal } from './AdminSoporteCrearModal';
import { AdminSolicitudesBajaModal } from "./AdminSolicitudesBajaModal";
// ─── Tipos Locales y Mapeos ────────────────────────────────────────────────────────
export type TabRole = "PADRE" | "TERAPEUTA" | "SOPORTE_TECNICO";
// Compatibilidad hacia atrás (re-exportado por Admin.tsx)
export type AccountRole = "familia" | "terapeuta";
export type AccountStatus = "activa" | "pendiente" | "suspendida";
export type ManagedAccount = { id: string; name: string; email: string; role: AccountRole; status: AccountStatus; createdAt: string; detail: string; avatar: string; phone?: string; specialty?: string };
export const INITIAL_ACCOUNTS: ManagedAccount[] = [];
export const STATUS_LABEL: Record<AccountStatus, string> = { activa: "Activa", pendiente: "Pendiente", suspendida: "Suspendida" };
export const STATUS_COLOR: Record<AccountStatus, { bg: string; color: string }> = { activa: { bg: "var(--color-ok-soft)", color: "var(--color-ok-ink)" }, pendiente: { bg: "var(--color-warn-soft)", color: "var(--color-warn-ink)" }, suspendida: { bg: "var(--color-danger-soft)", color: "var(--color-danger-ink)" } };
export function AdminCuentas({ go: _go }: { go: (v: View) => void }) {
  const [tab, setTab] = useState<TabRole>("PADRE");
  const [accountsRemote, setAccountsRemote] = useState<{
    isLoading: boolean;
    error: unknown;
    data: CuentaItem[] | undefined;
  }>({ isLoading: true, error: null, data: undefined });
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [search, setSearch] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  // Modales
  const [modal, setModal] = useState<
    "nueva" | "detail" | "editar" | "suspender" | "activar" | "eliminar" | null
  >(null);
  const [editOrigin, setEditOrigin] = useState<"table" | "detail">("table");
  const [selected, setSelected] = useState<CuentaItem | null>(null);
  // Estado para solicitudes de baja
  const [modalSolicitudesBaja, setModalSolicitudesBaja] = useState<boolean>(false);
  const [solicitudesBaja, setSolicitudesBaja] = useState<SolicitudBajaItem[]>([]);
  const [loadingSolicitudesBaja, setLoadingSolicitudesBaja] = useState<boolean>(false);
  const [errorSolicitudesBaja, setErrorSolicitudesBaja] = useState<string | null>(null);

  // Estado para gestión administrativa de hijos
  const [modalHijos, setModalHijos] = useState<boolean>(false);
  const [hijosPadre, setHijosPadre] = useState<PacienteItem[]>([]);
  const [loadingHijos, setLoadingHijos] = useState<boolean>(false);
  const [errorHijos, setErrorHijos] = useState<string | null>(null);
  const [hijoAReactivar, setHijoAReactivar] = useState<PacienteItem | null>(null);
  const [reactivando, setReactivando] = useState<boolean>(false);
  // Formulario de Creación
  const [formPadre, setFormPadre] = useState<CrearPadrePayload>({
    nombres: "", apellidos: "", email: "", password: "", parentesco: "Padre",
    hijos: [], telefono: "", direccion: "", tipo_documento: "DNI", numero_documento: "",
  });
  const [hijoEnEdicion, setHijoEnEdicion] = useState<RegistroHijo>(emptyChild());
  const [formTerapeuta, setFormTerapeuta] = useState<CrearTerapeutaPayload>({
    nombres: "", apellidos: "", email: "", password: "", especialidad: "Terapia de lenguaje",
    anios_experiencia: 1, idiomas: "Español", descripcion_profesional: "",
    tipo_documento: "DNI", numero_documento: "", ruc: "", razon_social: "",
  });
  // Formulario de Edición
  const [editForm, setEditForm] = useState<ActualizarCuentaPayload>({});
  // Carga inicial y refresco de cuentas
  async function cargarCuentas() {
    setAccountsRemote((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const res = await adminService.getCuentas();
      setAccountsRemote({ isLoading: false, error: null, data: res.items || [] });
    } catch (err: unknown) {
      setAccountsRemote((prev) => ({ ...prev, isLoading: false, error: err }));
    }
  }
  async function cargarSolicitudesBaja() {
    setLoadingSolicitudesBaja(true);
    setErrorSolicitudesBaja(null);
    try {
      const res = await adminService.getSolicitudesBaja();
      setSolicitudesBaja(res.items || []);
    } catch (err: unknown) {
      const msg =
        err instanceof ApiError ? err.message : "No pudimos cargar las bajas pendientes. Intenta nuevamente.";
      setErrorSolicitudesBaja(msg);
    } finally {
      setLoadingSolicitudesBaja(false);
    }
  }
  useEffect(() => {
    cargarCuentas();
    cargarSolicitudesBaja();
  }, []);
  // Notificación temporal
  function showToast(msg: string) {
    setSuccessBanner(msg);
    setTimeout(() => {
      setSuccessBanner(null);
    }, 4000);
  }
  const cuentas = accountsRemote.data ?? [];
  // Filtrado
  const visible = cuentas.filter(a => {
    const matchRole = a.rol === tab;
    const term = search.toLowerCase().trim();
    const matchSearch =
      !term ||
      a.nombres.toLowerCase().includes(term) ||
      a.apellidos.toLowerCase().includes(term) ||
      a.email.toLowerCase().includes(term) ||
      a.codigo_usuario.toLowerCase().includes(term);
    return matchRole && matchSearch;
  });
  const famCount = cuentas.filter(a => a.rol === "PADRE").length;
  const terCount = cuentas.filter(a => a.rol === "TERAPEUTA").length;
  const suspCount = cuentas.filter(a => !a.activo).length;
  const listState = getRemoteState(
    { isLoading: accountsRemote.isLoading, error: accountsRemote.error, data: accountsRemote.data === undefined ? undefined : visible },
    {
      onRetry: cargarCuentas,
      loadingText: "Cargando cuentas…",
      errorMessage: accountsRemote.error instanceof ApiError ? accountsRemote.error.message : "No pudimos cargar las cuentas. Intenta nuevamente.",
      isEmpty: (items) => items.length === 0,
      filtered: search.trim().length > 0,
      onClearFilters: () => setSearch(""),
      empty: {
        title: "No hay cuentas registradas",
        description: "Crea una cuenta nueva para comenzar a administrar accesos en esta categoría.",
        action: { label: "Nueva cuenta", onClick: openNueva },
      },
    },
  );
  function formatDate(dStr?: string | null) {
    const date = dStr ? new Date(dStr) : null;
    if (!date || Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  // Apertura de Modales
  function openNueva() {
    setFormPadre({ nombres: "", apellidos: "", email: "", password: "", parentesco: "Padre", hijos: [], telefono: "", direccion: "", tipo_documento: "DNI", numero_documento: "" });
    setHijoEnEdicion(emptyChild());
    setFormTerapeuta({ nombres: "", apellidos: "", email: "", password: "", especialidad: "Terapia de lenguaje", anios_experiencia: 1, idiomas: "Español", descripcion_profesional: "", tipo_documento: "DNI", numero_documento: "", ruc: "", razon_social: "" });
    setActionError(null);
    setModal("nueva");
  }
  function openDetail(acc: CuentaItem) {
    setSelected(acc);
    setModal("detail");
  }
  function openEditar(acc: CuentaItem, origin: "table" | "detail" = "table") {
    setEditOrigin(origin);
    setSelected(acc);
    if (acc.rol === "PADRE") {
      setEditForm({
        nombres: acc.nombres,
        apellidos: acc.apellidos,
        email: acc.email,
        parentesco: acc.tutor?.parentesco || "",
        telefono: acc.tutor?.telefono || "",
        direccion: acc.tutor?.direccion || "",
      });
    } else {
      setEditForm({
        nombres: acc.nombres,
        apellidos: acc.apellidos,
        email: acc.email,
        especialidad: acc.terapeuta?.especialidad || "",
        anios_experiencia: acc.terapeuta?.anios_experiencia || 0,
        idiomas: acc.terapeuta?.idiomas || "",
        descripcion_profesional: acc.terapeuta?.descripcion_profesional || "",
      });
    }
    setActionError(null);
    setModal("editar");
  }
  // Acciones CRUD
  async function handleCrear() {
    setSubmitting(true);
    setActionError(null);
    try {
      if (tab === "PADRE") {
        const res = await adminService.registrarFamilia(formPadre);
        setSuccessBanner(`${res.message} ${correoEstado(res.correo_bienvenida)}`.trim());
      } else if (tab === 'SOPORTE_TECNICO') {
        const { nombres, apellidos, email } = formTerapeuta;
        const res = await adminService.crearSoporte({ nombres, apellidos, email });
        setSuccessBanner(`${res.message} ${correoEstado(res.correo_bienvenida)}`.trim());
      } else {
        const res = await adminService.crearTerapeuta(formTerapeuta);
        setSuccessBanner(`${res.message} ${correoEstado(res.correo_bienvenida)}`.trim());
      }
      setModal(null);
      setFormPadre(f => ({ ...f, password: "" }));
      setFormTerapeuta(f => ({ ...f, password: "" }));
      await cargarCuentas();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "No pudimos crear la cuenta. Revisa los datos e intenta nuevamente.";
      setActionError(msg);
    } finally {
      setSubmitting(false);
    }
  }
  function correoEstado(estado?: "ENVIADO" | "PENDIENTE" | "NO_CONFIGURADO" | null) {
    if (estado === "ENVIADO") return "Enlace de activación enviado; debe crear su contraseña en dos horas.";
    if (estado === "PENDIENTE") return "Cuenta creada; enlace de activación pendiente.";
    if (estado === "NO_CONFIGURADO") return "Cuenta creada; correo no configurado.";
    return "";
  }
  async function handleGuardarEdicion() {
    if (!selected) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const res = await adminService.actualizarCuenta(selected.id_usuario, editForm);
      showToast(res.message);
      setModal(null);
      await cargarCuentas();
      if (res.cuenta) setSelected(res.cuenta);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "No pudimos actualizar la cuenta. Intenta nuevamente.";
      setActionError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSuspenderConfirmado() {
    if (!selected) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const res = await adminService.suspenderCuenta(selected.id_usuario);
      showToast(res.message);
      setModal(null);
      await cargarCuentas();
      if (res.cuenta) setSelected(res.cuenta);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "No pudimos suspender la cuenta. Intenta nuevamente.";
      setActionError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleActivarConfirmado() {
    if (!selected) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const res = await adminService.activarCuenta(selected.id_usuario);
      showToast(res.message);
      setModal(null);
      await cargarCuentas();
      if (res.cuenta) setSelected(res.cuenta);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "No pudimos activar la cuenta. Intenta nuevamente.";
      setActionError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEliminarConfirmado() {
    if (!selected) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const res = await adminService.eliminarCuenta(selected.id_usuario);
      showToast(res.message);
      setModal(null);
      setSelected(null);
      await cargarCuentas();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "No pudimos eliminar la cuenta. Intenta nuevamente.";
      setActionError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAbrirHijos(id_usuario: number) {
    setLoadingHijos(true);
    setErrorHijos(null);
    setModalHijos(true);
    try {
      const res = await adminService.getHijosDePadre(id_usuario);
      setHijosPadre(res.items || []);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "No pudimos cargar los hijos asociados. Intenta nuevamente.";
      setErrorHijos(msg);
    } finally {
      setLoadingHijos(false);
    }
  }

  async function handleConfirmarReactivacion() {
    if (!hijoAReactivar || !selected) return;
    setReactivando(true);
    try {
      const res = await adminService.reactivarHijo(hijoAReactivar.id_paciente);
      showToast(res.message);
      setHijoAReactivar(null);
      const updated = await adminService.getHijosDePadre(selected.id_usuario);
      setHijosPadre(updated.items || []);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "No pudimos reactivar al paciente. Intenta nuevamente.";
      setErrorHijos(msg);
    } finally {
      setReactivando(false);
    }
  }

  return (
    <PageShell>
      {/* Notificación de éxito */}
      {successBanner && (
        <div className="bg-ok-soft border-2 border-ok/30 text-ok-ink rounded-2xl px-4 py-3 flex items-center justify-between text-sm font-bold">
          <div className="flex items-center gap-2">
            <CheckCircle size={18} className="text-ok flex-shrink-0" />
            <span>{successBanner}</span>
          </div>
          <Btn variant="ghost" size="sm" onClick={() => setSuccessBanner(null)} aria-label="Cerrar aviso" className="min-h-11 min-w-11 !px-2 text-ok-ink hover:bg-ok/10 hover:text-ink">
            <X size={16} />
          </Btn>
        </div>
      )}

      {/* Notificación de error global */}
      {actionError && (
        <div role="alert" className="bg-danger-soft border-2 border-danger/30 text-danger-ink rounded-2xl px-4 py-3 flex items-center justify-between text-sm font-bold">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} className="text-danger flex-shrink-0" />
            <span>{actionError}</span>
          </div>
          <Btn variant="ghost" size="sm" onClick={() => setActionError(null)} aria-label="Cerrar aviso" className="min-h-11 min-w-11 !px-2 text-danger-ink hover:bg-danger/10 hover:text-ink">
            <X size={16} />
          </Btn>
        </div>
      )}

      <PageHeader
        title="Gestión de cuentas"
        description="Entrada principal para dar de alta familias con sus hijos, terapeutas y Soporte Técnico, y para administrar sus accesos."
        actions={
          <>
            <Btn
              variant="outline"
              onClick={cargarCuentas}
              disabled={accountsRemote.isLoading}
              title="Actualizar listado"
              aria-label="Actualizar listado"
              className="!px-3 min-w-11"
            >
              <RefreshCw size={18} className={accountsRemote.isLoading ? "animate-spin motion-reduce:animate-none" : ""} />
            </Btn>
            <Btn variant="primary" onClick={openNueva}>
              <Plus size={18} /> Nueva cuenta
            </Btn>
          </>
        }
      />

      {/* Stats Cards & Tabs/Search */}
      <AdminCuentasStats
        famCount={famCount}
        terCount={terCount}
        activasCount={cuentas.filter((a) => a.activo).length}
        suspCount={suspCount}
        tab={tab}
        search={search}
        onTabChange={(t) => {
          setTab(t);
          setSearch("");
        }}
        onSearchChange={setSearch}
        solicitudesBajaCount={solicitudesBaja.filter((s) => s.cuenta_activa).length}
        onOpenSolicitudesBaja={() => {
          setModalSolicitudesBaja(true);
          void cargarSolicitudesBaja();
        }}
      />

      {/* Listado de Cuentas */}
      {listState ? (
        <StateView {...listState} />
      ) : (
        <AdminCuentasTable
          visible={visible}
          openDetail={openDetail}
          openEditar={openEditar}
          formatDate={formatDate}
        />
      )}

      {/* ── Modales de Administración de Cuentas e Hijos ── */}
      <AdminCuentasDetalleModal
        modal={modalHijos ? null : modal}
        selected={selected}
        errorBanner={actionError}
        submitting={submitting}
        formatDate={formatDate}
        onClose={() => setModal(null)}
        onOpenEditar={(acc) => openEditar(acc, "detail")}
        onOpenHijos={handleAbrirHijos}
        onSetModal={setModal}
        onConfirmSuspender={handleSuspenderConfirmado}
        onConfirmActivar={handleActivarConfirmado}
        onConfirmEliminar={handleEliminarConfirmado}
      />

      <AdminCuentasCrearModal
        isOpen={modal === "nueva" && tab !== 'SOPORTE_TECNICO'}
        tab={tab}
        errorBanner={actionError}
        formPadre={formPadre}
        formTerapeuta={formTerapeuta}
        setFormPadre={setFormPadre}
        setFormTerapeuta={setFormTerapeuta}
        hijoEnEdicion={hijoEnEdicion}
        setHijoEnEdicion={setHijoEnEdicion}
        submitting={submitting}
        onClose={() => setModal(null)}
        onCrear={handleCrear}
      />

      <AdminSoporteCrearModal open={modal === 'nueva' && tab === 'SOPORTE_TECNICO'} value={formTerapeuta} onChange={(identity) => setFormTerapeuta((current) => ({ ...current, ...identity }))} onClose={() => setModal(null)} onCreate={handleCrear} busy={submitting} error={actionError} />

      <AdminCuentasEditarModal
        isOpen={modal === "editar"}
        selected={selected}
        errorBanner={actionError}
        editForm={editForm}
        setEditForm={setEditForm}
        submitting={submitting}
        onClose={() => setModal(editOrigin === "detail" ? "detail" : null)}
        onGuardar={handleGuardarEdicion}
      />

      <AdminCuentasHijosModal
        modalHijos={modalHijos}
        selected={selected}
        loadingHijos={loadingHijos}
        errorHijos={errorHijos}
        hijosPadre={hijosPadre}
        hijoAReactivar={hijoAReactivar}
        reactivando={reactivando}
        onClose={() => setModalHijos(false)}
        onRetry={() => {
          if (selected) void handleAbrirHijos(selected.id_usuario);
        }}
        onSelectReactivar={(hijo) => setHijoAReactivar(hijo)}
        onCancelReactivar={() => setHijoAReactivar(null)}
        onConfirmReactivar={handleConfirmarReactivacion}
      />
      <AdminSolicitudesBajaModal
        isOpen={modalSolicitudesBaja}
        loading={loadingSolicitudesBaja}
        error={errorSolicitudesBaja}
        items={solicitudesBaja}
        formatDate={formatDate}
        onClose={() => setModalSolicitudesBaja(false)}
        onRefresh={() => {
          void cargarSolicitudesBaja();
        }}
        onInspectAccount={(idUsuario) => {
          const found = cuentas.find((c) => c.id_usuario === idUsuario);
          setModalSolicitudesBaja(false);
          if (found) {
            setTab(found.rol === "TERAPEUTA" ? "TERAPEUTA" : found.rol === "SOPORTE_TECNICO" ? "SOPORTE_TECNICO" : "PADRE");
            openDetail(found);
          }
        }}
      />
    </PageShell>
  );
}
