/**
 * Tipos de dominio para el sistema de autenticación y roles de ASHAKids.
 */

export type SemanticRole = "PADRE" | "TERAPEUTA" | "ADMIN" | "SOPORTE_TECNICO";

export interface User {
  id_usuario: number;
  email: string;
  nombres: string;
  apellidos: string;
  codigo_usuario: string;
  rol: SemanticRole;
  roles: SemanticRole[];
  activo: boolean;
  password_change_required?: boolean;
}

export interface LoginCredentials {
  codigo_usuario: string;
  password: string;
  remember?: boolean;
}

export interface AuthResponse {
  user: User;
  message: string;
}

export interface LoginResponse {
  requires_2fa?: boolean;
  mfa_ticket?: string;
  user: User;
  message: string;
}

export interface TwoFactorSetupData {
  qr_code: string;
  secret: string;
  manual_code: string;
  uri: string;
}

export interface TwoFactorStatusResponse {
  totp_activado: boolean;
}

export interface MessageResponse {
  message: string;
  success: boolean;
}

export interface AuthState {
  user: User | null;
  role: SemanticRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface TutorData {
  id_tutor: number | null;
  parentesco: string | null;
  telefono: string | null;
  direccion: string | null;
}

export type TipoDocumento = "DNI" | "CE" | "PASAPORTE";

export interface RucData {
  ruc: string;
  razonSocial: string;
  estado: string;
  condicion: string;
  direccion: string;
  departamento?: string;
  provincia?: string;
  distrito?: string;
  fuente?: "DECOLECTA_SUNAT" | "MOCK_DESARROLLO";
}

export interface RucResponse {
  success: boolean;
  data?: RucData;
  message?: string;
}

export interface PadreProfileResponse {
  user: User;
  perfil_tutor: TutorData | null;
}

export interface TerapeutaData {
  id_terapeuta: number | null;
  especialidad: string | null;
  anios_experiencia: number | null;
  idiomas: string | null;
  descripcion_profesional: string | null;
  telefono?: string | null;
  cedula_profesional?: string | null;
  foto_perfil_url?: string | null;
}

export interface TerapeutaProfileResponse {
  user: User;
  perfil_terapeuta: TerapeutaData | null;
}

export interface AdministradorData {
  id_administrador: number | null;
  fecha_creacion: string | null;
}

export interface AdminProfileResponse {
  user: User;
  perfil_admin: AdministradorData | null;
}

export interface CuentaItem {
  id_usuario: number;
  codigo_usuario: string;
  email: string;
  nombres: string;
  apellidos: string;
  rol: SemanticRole;
  activo: boolean;
  /** Nombre que envía el listado de cuentas de administración. */
  creado_en?: string;
  fecha_creacion?: string;
  tutor?: TutorData | null;
  terapeuta?: TerapeutaData | null;
}

export interface CuentaListResponse {
  items: CuentaItem[];
  total: number;
}

export interface OperacionCuentaResponse {
  message: string;
  cuenta?: CuentaItem | null;
  correo_bienvenida?: "ENVIADO" | "PENDIENTE" | "NO_CONFIGURADO" | null;
}

export interface CrearPadrePayload {
  nombres: string;
  apellidos: string;
  email: string;
  password?: string;
  parentesco?: string;
  telefono?: string;
  direccion?: string;
  tipo_documento?: TipoDocumento;
  numero_documento?: string;
  hijos?: RegistroHijo[];
}

export interface RegistroHijo {
  nombres_paciente: string;
  apellidos_paciente: string;
  fecha_nacimiento: string;
  sexo: string;
  /** Dato de captura administrativa; la edad clínica se deriva de la fecha. */
  edad?: number;
}

export interface CrearTerapeutaPayload {
  nombres: string;
  apellidos: string;
  email: string;
  password?: string;
  especialidad?: string;
  anios_experiencia?: number;
  idiomas?: string;
  descripcion_profesional?: string;
  tipo_documento?: TipoDocumento;
  numero_documento?: string;
  ruc?: string;
  razon_social?: string;
}

export interface ActualizarCuentaPayload {
  nombres?: string;
  apellidos?: string;
  email?: string;
  parentesco?: string;
  telefono?: string;
  direccion?: string;
  especialidad?: string;
  anios_experiencia?: number;
  idiomas?: string;
  descripcion_profesional?: string;
}
