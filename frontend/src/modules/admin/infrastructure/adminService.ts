/**
 * Servicio de llamadas HTTP para el área de Administración.
 */

import { apiClient } from "@/core/api/client";
import {
  ActualizarCuentaPayload,
  AdminProfileResponse,
  CrearPadrePayload,
  CrearTerapeutaPayload,
  CuentaItem,
  CuentaListResponse,
  OperacionCuentaResponse,
} from "@/modules/auth/domain/auth";
import { HijoListResponse, OperacionHijoResponse } from "@/modules/pacientes/domain/pacientes";

export const adminService = {
  async reenviarActivacion(id: number): Promise<{ correo_estado: 'ENVIADO' | 'PENDIENTE' | 'NO_CONFIGURADO'; activation_url?: string }> {
    return apiClient.post(`/admin/cuentas/${id}/reenviar-activacion`);
  },
  crearSoporte: (payload: { nombres: string; apellidos: string; email: string }) =>
    apiClient.post<OperacionCuentaResponse>('/admin/cuentas/soporte', payload),
  async getAuditoria(params?: { limit?: number; cursor_fecha?: string; cursor_id?: number }): Promise<AuditoriaResponse> {
    return apiClient.get("/admin/auditoria", { params });
  },
  /** Solicitudes de baja de cuenta enviadas por padres (GET /admin/solicitudes-baja). */
  async getSolicitudesBaja(): Promise<SolicitudesBajaResponse> {
    return apiClient.get<SolicitudesBajaResponse>("/admin/solicitudes-baja");
  },
  /** Solicitudes de acceso familiar recibidas por WhatsApp (GET /admin/solicitudes-acceso). */
  async getSolicitudesAcceso(estado?: SolicitudAccesoEstado): Promise<SolicitudesAccesoResponse> {
    return apiClient.get<SolicitudesAccesoResponse>("/admin/solicitudes-acceso", { params: { estado } });
  },
  async aprobarSolicitudAcceso(id: number): Promise<ResultadoSolicitudAcceso> {
    return apiClient.post<ResultadoSolicitudAcceso>(`/admin/solicitudes-acceso/${id}/aprobar`);
  },
  async rechazarSolicitud(id: number, motivo: string): Promise<ResultadoSolicitudAcceso> {
    return apiClient.post<ResultadoSolicitudAcceso>(`/admin/solicitudes-acceso/${id}/rechazar`, { motivo });
  },
  async verificarDniSolicitud(id: number): Promise<VerificarDniResponse> {
    return apiClient.post<VerificarDniResponse>(`/admin/solicitudes-acceso/${id}/verificar-dni`);
  },
  async registrarFamilia(payload: CrearPadrePayload): Promise<OperacionCuentaResponse> {
    const { password, hijos, tipo_documento: _tipoDocumento, numero_documento: _numeroDocumento, ...adulto } = payload;
    return apiClient.post<OperacionCuentaResponse>("/admin/familias", {
      ...adulto,
      // edad se usa para validar la captura; el backend persiste la fecha de nacimiento.
      hijos: (hijos ?? []).map(({ edad: _edad, ...hijo }) => hijo),
    });
  },
  /**
   * Consulta el perfil del administrador autenticado (GET /api/v1/admin/me).
   * Requiere sesión activa y rol ADMIN.
   */
  async getMe(): Promise<AdminProfileResponse> {
    return apiClient.get<AdminProfileResponse>("/admin/me");
  },

  /**
   * Lista cuentas registradas con filtros opcionales (GET /api/v1/admin/cuentas).
   */
  async getCuentas(params?: {
    rol?: string;
    search?: string;
    activo?: boolean;
  }): Promise<CuentaListResponse> {
    const query = new URLSearchParams();
    if (params?.rol) query.append("rol", params.rol);
    if (params?.search) query.append("search", params.search);
    if (params?.activo !== undefined) query.append("activo", String(params.activo));

    const qs = query.toString();
    const endpoint = `/admin/cuentas${qs ? `?${qs}` : ""}`;
    return apiClient.get<CuentaListResponse>(endpoint);
  },

  /**
   * Obtiene el detalle de una cuenta individual (GET /api/v1/admin/cuentas/{id}).
   */
  async getCuenta(id_usuario: number): Promise<CuentaItem> {
    return apiClient.get<CuentaItem>(`/admin/cuentas/${id_usuario}`);
  },

  /**
   * Crea una nueva cuenta de Padre/Tutor (POST /api/v1/admin/cuentas/padres).
   */
  async crearPadre(payload: CrearPadrePayload): Promise<OperacionCuentaResponse> {
    const { password, ...account } = payload;
    return apiClient.post<OperacionCuentaResponse>("/admin/cuentas/padres", account);
  },

  /**
   * Crea una nueva cuenta de Terapeuta (POST /api/v1/admin/cuentas/terapeutas).
   */
  async crearTerapeuta(payload: CrearTerapeutaPayload): Promise<OperacionCuentaResponse> {
    const { password, ...account } = payload;
    return apiClient.post<OperacionCuentaResponse>("/admin/cuentas/terapeutas", account);
  },

  /**
   * Actualiza datos de usuario y perfil (PATCH /api/v1/admin/cuentas/{id}).
   */
  async actualizarCuenta(
    id_usuario: number,
    payload: ActualizarCuentaPayload
  ): Promise<OperacionCuentaResponse> {
    return apiClient.put<OperacionCuentaResponse>(
      `/admin/cuentas/${id_usuario}`,
      payload,
      { method: "PATCH" }
    );
  },

  /**
   * Suspende lógicamente una cuenta y revoca sesiones (PATCH /api/v1/admin/cuentas/{id}/suspender).
   */
  async suspenderCuenta(id_usuario: number): Promise<OperacionCuentaResponse> {
    return apiClient.put<OperacionCuentaResponse>(
      `/admin/cuentas/${id_usuario}/suspender`,
      {},
      { method: "PATCH" }
    );
  },

  /**
   * Reactiva una cuenta suspendida (PATCH /api/v1/admin/cuentas/{id}/activar).
   */
  async activarCuenta(id_usuario: number): Promise<OperacionCuentaResponse> {
    return apiClient.put<OperacionCuentaResponse>(
      `/admin/cuentas/${id_usuario}/activar`,
      {},
      { method: "PATCH" }
    );
  },

  /**
   * Elimina permanentemente una cuenta si no posee dependencias clínicas (DELETE /api/v1/admin/cuentas/{id}).
   */
  async eliminarCuenta(id_usuario: number): Promise<OperacionCuentaResponse> {
    return apiClient.del<OperacionCuentaResponse>(`/admin/cuentas/${id_usuario}`);
  },

  /**
   * Obtiene todos los hijos asociados a una cuenta de padre (activos e inactivos).
   */
  async getHijosDePadre(id_usuario: number): Promise<HijoListResponse> {
    return apiClient.get<HijoListResponse>(`/admin/cuentas/${id_usuario}/hijos`);
  },

  /**
   * Reactiva un paciente inactivo (PATCH /api/v1/admin/pacientes/{id}/reactivar).
   */
  async reactivarHijo(id_paciente: number): Promise<OperacionHijoResponse> {
    return apiClient.patch<OperacionHijoResponse>(
      `/admin/pacientes/${id_paciente}/reactivar`,
      {}
    );
  },
};

export const SOLICITUDES_QUERY_KEY = ["admin", "solicitudes-acceso"] as const;
export const SOLICITUDES_PENDIENTES_QUERY_KEY = ["admin", "solicitudes-acceso", "PENDIENTE"] as const;

export type SolicitudAccesoEstado = "PENDIENTE" | "PROCESANDO" | "APROBADA" | "RECHAZADA";
export type DniVerificacionEstado = "COINCIDE" | "NO_COINCIDE" | "NO_ENCONTRADO" | "NO_CONFIGURADO" | "ERROR";

export interface SolicitudAcceso {
  id_solicitud: number;
  telefono: string | null;
  nombres: string | null;
  apellidos: string | null;
  dni: string | null;
  email: string | null;
  estado: SolicitudAccesoEstado;
  consentimiento_en: string;
  id_usuario_creado: number | null;
  revisado_por: number | null;
  revisado_en: string | null;
  correo_estado: string | null;
  aviso_whatsapp_estado: string | null;
  motivo_rechazo: string | null;
  dni_verificacion_estado: DniVerificacionEstado | null;
  dni_verificado_en: string | null;
  ultimo_mensaje_en: string;
  creado_en: string;
}

export interface SolicitudesAccesoResponse {
  items: SolicitudAcceso[];
  total: number;
}

export interface VerificarDniResponse {
  estado: DniVerificacionEstado;
  verificado_en: string | null;
  nombre_reniec?: string;
  solicitud: SolicitudAcceso;
}

export interface ResultadoSolicitudAcceso {
  message: string;
  solicitud: SolicitudAcceso;
  /** 'ENVIADO' solo si el enlace de activación salió por correo. */
  correo_bienvenida?: string | null;
  /** ENVIADO | NO_CONFIGURADO | ERROR | FUERA_DE_VENTANA | OMITIDO */
  aviso_whatsapp?: string;
  /** Solo al rechazar: ENVIADO | NO_CONFIGURADO | FALLO */
  correo_rechazo?: "ENVIADO" | "NO_CONFIGURADO" | "FALLO";
}

export interface SolicitudBajaItem {
  id_solicitud: number;
  id_usuario: number;
  padre_nombre: string;
  codigo_usuario: string;
  email: string;
  cuenta_activa: boolean;
  estado: string;
  fecha_solicitud: string | null;
}

export interface SolicitudesBajaResponse {
  items: SolicitudBajaItem[];
  total: number;
}

export type AuditoriaCursor = {
  cursor_fecha: string;
  cursor_id: number;
};

export type AuditoriaResponse = {
  items: AuditoriaItem[];
  total: number;
  hasMore: boolean;
  nextCursor: AuditoriaCursor | null;
};

export type AuditoriaCambioSeguro = {
  campo: string;
  etiqueta: string;
  anterior: string | boolean | null;
  nuevo: string | boolean | null;
  solo_campo_modificado?: boolean;
};

export type AuditoriaItem = {
  id_auditoria: number;
  actor: string | null;
  nombre_tabla: string;
  nombre_entidad: string;
  accion: string;
  fecha_evento: string;
  cambios_seguros?: AuditoriaCambioSeguro[];
};

