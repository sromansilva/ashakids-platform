import { useEffect, useState } from "react";
import {
  Plus,
  X,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { View } from "@/shared/domain/types/navigation";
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
export const STATUS_COLOR: Record<AccountStatus, { bg: string; color: string }> = { activa: { bg: "#ECFDF5", color: "#059669" }, pendiente: { bg: "#FFFBEB", color: "#D97706" }, suspendida: { bg: "#FEF2F2", color: "#DC2626" } };
export function AdminCuentas({ go: _go }: { go: (v: View) => void }) {
  const [tab, setTab] = useState<TabRole>("PADRE");
  const [cuentas, setCuentas] = useState<CuentaItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [search, setSearch] = useState("");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  // Modales
  const [modal, setModal] = useState<
    "nueva" | "detail" | "editar" | "suspender" | "activar" | "eliminar" | null
  >(null);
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
    setLoading(true);
    setErrorBanner(null);
    try {
      const res = await adminService.getCuentas();
      setCuentas(res.items || []);
    } catch (err: unknown) {
      const msg =
        err instanceof ApiError ? err.message : "Error al cargar las cuentas del sistema.";
      setErrorBanner(msg);
    } finally {
      setLoading(false);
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
        err instanceof ApiError ? err.message : "Error al cargar las solicitudes de baja.";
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
    setErrorBanner(null);
    setModal("nueva");
  }
  function openDetail(acc: CuentaItem) {
    setSelected(acc);
    setModal("detail");
  }
  function openEditar(acc: CuentaItem) {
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
    setErrorBanner(null);
    setModal("editar");
  }
  // Acciones CRUD
  async function handleCrear() {
    setSubmitting(true);
    setErrorBanner(null);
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
      const msg = err instanceof ApiError ? err.message : "Error al crear la cuenta.";
      setErrorBanner(msg);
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
    setErrorBanner(null);
    try {
      const res = await adminService.actualizarCuenta(selected.id_usuario, editForm);
      showToast(res.message);
      setModal(null);
      await cargarCuentas();
      if (res.cuenta) setSelected(res.cuenta);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "Error al actualizar la cuenta.";
      setErrorBanner(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSuspenderConfirmado() {
    if (!selected) return;
    setSubmitting(true);
    setErrorBanner(null);
    try {
      const res = await adminService.suspenderCuenta(selected.id_usuario);
      showToast(res.message);
      setModal(null);
      await cargarCuentas();
      if (res.cuenta) setSelected(res.cuenta);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "Error al suspender la cuenta.";
      setErrorBanner(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleActivarConfirmado() {
    if (!selected) return;
    setSubmitting(true);
    setErrorBanner(null);
    try {
      const res = await adminService.activarCuenta(selected.id_usuario);
      showToast(res.message);
      setModal(null);
      await cargarCuentas();
      if (res.cuenta) setSelected(res.cuenta);
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "Error al activar la cuenta.";
      setErrorBanner(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEliminarConfirmado() {
    if (!selected) return;
    setSubmitting(true);
    setErrorBanner(null);
    try {
      const res = await adminService.eliminarCuenta(selected.id_usuario);
      showToast(res.message);
      setModal(null);
      setSelected(null);
      await cargarCuentas();
    } catch (err: unknown) {
      const msg = err instanceof ApiError ? err.message : "Error al eliminar la cuenta.";
      setErrorBanner(msg);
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
      const msg = err instanceof ApiError ? err.message : "Error al cargar los hijos.";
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
      const msg = err instanceof ApiError ? err.message : "Error al reactivar el paciente.";
      setErrorHijos(msg);
    } finally {
      setReactivando(false);
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Notificación de éxito */}
      {successBanner && (
        <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl px-4 py-3 flex items-center justify-between text-sm font-bold shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle size={18} className="text-emerald-500 flex-shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button onClick={() => setSuccessBanner(null)} className="text-emerald-600 hover:text-emerald-800">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Notificación de error global */}
      {errorBanner && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl px-4 py-3 flex items-center justify-between text-sm font-bold shadow-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} className="text-red-500 flex-shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button onClick={() => setErrorBanner(null)} className="text-red-600 hover:text-red-800">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-ak-text tracking-tight">Gestión de Cuentas</h1>
          <p className="text-ak-body text-ak-text-muted font-medium mt-1">
            Registra familias, terapeutas y soporte técnico; administra sus accesos.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={cargarCuentas}
            disabled={loading}
            title="Actualizar listado"
            className="w-11 h-11 rounded-ak-control border border-ak-border-subtle bg-ak-surface-card text-ak-text-muted hover:bg-ak-surface-hover hover:text-ak-text transition-colors flex items-center justify-center shadow-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-ak-focus"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          </button>
          <button
            onClick={openNueva}
            className="flex items-center gap-2 px-5 py-2.5 rounded-ak-control font-extrabold text-ak-caption text-white bg-ak-accent hover:bg-ak-accent-hover shadow-sm transition-all active:scale-[.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-ak-focus"
          >
            <Plus size={18} /> Nueva cuenta
          </button>
        </div>
      </div>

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
      <AdminCuentasTable
        loading={loading}
        visible={visible}
        openDetail={openDetail}
        openEditar={openEditar}
        formatDate={formatDate}
      />

      {/* ── Modales de Administración de Cuentas e Hijos ── */}
      <AdminCuentasDetalleModal
        modal={modal}
        selected={selected}
        errorBanner={errorBanner}
        submitting={submitting}
        formatDate={formatDate}
        onClose={() => setModal(null)}
        onOpenEditar={openEditar}
        onOpenHijos={handleAbrirHijos}
        onSetModal={setModal}
        onConfirmSuspender={handleSuspenderConfirmado}
        onConfirmActivar={handleActivarConfirmado}
        onConfirmEliminar={handleEliminarConfirmado}
      />

      <AdminCuentasCrearModal
        isOpen={modal === "nueva" && tab !== 'SOPORTE_TECNICO'}
        tab={tab}
        errorBanner={errorBanner}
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

      <AdminSoporteCrearModal open={modal === 'nueva' && tab === 'SOPORTE_TECNICO'} value={formTerapeuta} onChange={(identity) => setFormTerapeuta((current) => ({ ...current, ...identity }))} onClose={() => setModal(null)} onCreate={handleCrear} busy={submitting} error={errorBanner} />

      <AdminCuentasEditarModal
        isOpen={modal === "editar"}
        selected={selected}
        errorBanner={errorBanner}
        editForm={editForm}
        setEditForm={setEditForm}
        submitting={submitting}
        onClose={() => setModal("detail")}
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
    </div>
  );
}
