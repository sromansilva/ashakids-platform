import type React from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';

export type RoleMode = 'terapeuta' | 'padre';
export type DensityMode = 'comfortable' | 'compact';
export type ComposerMode = 'public' | 'internal';

export interface SwatchItem {
  token: string;
  hex: string;
  usage: string;
  cssVar?: string;
}

export interface SemanticAccentItem {
  token: string;
  terapeutaHex: string;
  padreHex: string;
  usage: string;
}

export interface StatusItem {
  id: string;
  label: string;
  sampleText: string;
  iconName: string;
  bg: string;
  border: string;
  fg: string;
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number; 'aria-hidden'?: boolean }>;
}

export interface PatientItem {
  id: string;
  name: string;
  area: string;
  nextTime: string;
}

export interface AppointmentItem {
  id: string;
  time: string;
  patient: string;
  reason: string;
  modality: string;
  status: 'completada' | 'en_curso' | 'pendiente' | 'reprogramada';
  statusLabel: string;
}

export interface SupportMessage {
  id: string;
  visibility: ComposerMode;
  author: string;
  time: string;
  body: string;
}

export const PRIMITIVE_SWATCHES: readonly SwatchItem[] = [
  { token: '--ak-ink-900', hex: '#1C1135', usage: 'Texto principal (tinta ASHA)', cssVar: 'var(--ak-ink-900)' },
  { token: '--ak-ink-700', hex: '#4B4264', usage: 'Texto fuerte secundario', cssVar: 'var(--ak-ink-700)' },
  { token: '--ak-ink-600', hex: '#615274', usage: 'Texto secundario', cssVar: 'var(--ak-ink-600)' },
  { token: '--ak-ink-500', hex: '#6E6386', usage: 'Texto atenuado (contraste 4.5:1)', cssVar: 'var(--ak-ink-500)' },
  { token: '--ak-ink-400', hex: '#9E95B7', usage: 'Deshabilitado e iconos decorativos', cssVar: 'var(--ak-ink-400)' },
  { token: '--ak-line-200', hex: '#E8E5F4', usage: 'Borde sutil', cssVar: 'var(--ak-line-200)' },
  { token: '--ak-line-300', hex: '#D9D4EA', usage: 'Borde estándar', cssVar: 'var(--ak-line-300)' },
  { token: '--ak-line-500', hex: '#9389B2', usage: 'Borde fuerte y controles', cssVar: 'var(--ak-line-500)' },
  { token: '--ak-paper', hex: '#F7F6FB', usage: 'Fondo de página', cssVar: 'var(--ak-paper)' },
  { token: '--ak-white', hex: '#FFFFFF', usage: 'Superficie de trabajo', cssVar: 'var(--ak-white)' },
  { token: '--ak-mist', hex: '#F1EFF8', usage: 'Superficie hundida', cssVar: 'var(--ak-mist)' },
];

export const LEAF_SCALE: readonly { token: string; step: string; hex: string; note: string }[] = [
  { token: '--ak-leaf-50', step: '50', hex: '#F1F8F3', note: 'Fondo muy suave' },
  { token: '--ak-leaf-100', step: '100', hex: '#E5F2E9', note: 'Salvia de selección' },
  { token: '--ak-leaf-200', step: '200', hex: '#C6E2CF', note: 'Salvia en hover' },
  { token: '--ak-leaf-300', step: '300', hex: '#97C9A9', note: 'Trazos suaves' },
  { token: '--ak-leaf-400', step: '400', hex: '#5EA47E', note: 'Acento medio' },
  { token: '--ak-leaf-500', step: '500', hex: '#2F7F5D', note: 'Realce interactivo' },
  { token: '--ak-leaf-600', step: '600', hex: '#21654D', note: 'Base clínica' },
  { token: '--ak-leaf-700', step: '700', hex: '#1A5240', note: 'Hover y texto sobre suave' },
  { token: '--ak-leaf-800', step: '800', hex: '#143F31', note: 'Estado pulsado' },
  { token: '--ak-leaf-900', step: '900', hex: '#0D2B21', note: 'Profundidad máxima' },
];

export const SEMANTIC_ACCENT_TOKENS: readonly SemanticAccentItem[] = [
  { token: '--ak-accent', terapeutaHex: '#21654D', padreHex: '#6B46FE', usage: 'Acción principal y estado activo' },
  { token: '--ak-accent-hover', terapeutaHex: '#1A5240', padreHex: '#5833EA', usage: 'Hover de acción principal' },
  { token: '--ak-accent-pressed', terapeutaHex: '#143F31', padreHex: '#4C2AD0', usage: 'Pulsado de acción principal' },
  { token: '--ak-accent-soft', terapeutaHex: '#E5F2E9', padreHex: '#EDE9FE', usage: 'Fondo suave de selección' },
  { token: '--ak-accent-soft-hover', terapeutaHex: '#C6E2CF', padreHex: '#DDD6FE', usage: 'Hover sobre fondo suave' },
  { token: '--ak-accent-text', terapeutaHex: '#1A5240', padreHex: '#5B21B6', usage: 'Texto sobre fondo suave' },
  { token: '--ak-on-accent', terapeutaHex: '#FFFFFF', padreHex: '#FFFFFF', usage: 'Texto sobre acento sólido' },
  { token: '--ak-focus', terapeutaHex: '#21654D', padreHex: '#6B46FE', usage: 'Anillo de foco visible' },
  { token: '--ak-select-bar', terapeutaHex: '#21654D', padreHex: '#6B46FE', usage: 'Barra vertical de 3 px' },
];

export const SEMANTIC_COMMON_TOKENS: readonly SwatchItem[] = [
  { token: '--ak-surface-page', hex: '#F7F6FB', usage: 'Lienzo general', cssVar: 'var(--ak-surface-page)' },
  { token: '--ak-surface-card', hex: '#FFFFFF', usage: 'Paneles y bloques de trabajo', cssVar: 'var(--ak-surface-card)' },
  { token: '--ak-surface-sunken', hex: '#F1EFF8', usage: 'Cabeceras de tabla y zonas en reposo', cssVar: 'var(--ak-surface-sunken)' },
  { token: '--ak-text', hex: '#1C1135', usage: 'Texto principal', cssVar: 'var(--ak-text)' },
  { token: '--ak-text-2', hex: '#615274', usage: 'Texto secundario', cssVar: 'var(--ak-text-2)' },
  { token: '--ak-text-muted', hex: '#6E6386', usage: 'Metadatos y descripciones', cssVar: 'var(--ak-text-muted)' },
  { token: '--ak-border-subtle', hex: '#E8E5F4', usage: 'Divisores y contorno de panel', cssVar: 'var(--ak-border-subtle)' },
  { token: '--ak-border', hex: '#D9D4EA', usage: 'Borde de bloques y filas', cssVar: 'var(--ak-border)' },
  { token: '--ak-border-strong', hex: '#9389B2', usage: 'Controles de formulario', cssVar: 'var(--ak-border-strong)' },
];

export const STATUS_ITEMS: readonly StatusItem[] = [
  {
    id: 'success',
    label: 'Éxito',
    sampleText: 'Reporte clínico guardado y firmado',
    iconName: 'CircleCheck',
    bg: 'var(--ak-success-bg)',
    border: 'var(--ak-success-border)',
    fg: 'var(--ak-success-fg)',
    Icon: CircleCheck,
  },
  {
    id: 'warning',
    label: 'Atención',
    sampleText: 'Falta confirmar el consentimiento de audio',
    iconName: 'TriangleAlert',
    bg: 'var(--ak-warning-bg)',
    border: 'var(--ak-warning-border)',
    fg: 'var(--ak-warning-fg)',
    Icon: TriangleAlert,
  },
  {
    id: 'error',
    label: 'Error',
    sampleText: 'No se pudo generar el enlace de Google Meet',
    iconName: 'CircleAlert',
    bg: 'var(--ak-danger-bg)',
    border: 'var(--ak-danger-border)',
    fg: 'var(--ak-danger-fg)',
    Icon: CircleAlert,
  },
  {
    id: 'info',
    label: 'Información',
    sampleText: 'La sesión virtual se habilita 5 minutos antes',
    iconName: 'Info',
    bg: 'var(--ak-info-bg)',
    border: 'var(--ak-info-border)',
    fg: 'var(--ak-info-fg)',
    Icon: Info,
  },
];

export const SPACING_STEPS: readonly { token: string; px: number }[] = [
  { token: '--ak-space-1', px: 4 },
  { token: '--ak-space-2', px: 8 },
  { token: '--ak-space-3', px: 12 },
  { token: '--ak-space-4', px: 16 },
  { token: '--ak-space-5', px: 20 },
  { token: '--ak-space-6', px: 24 },
  { token: '--ak-space-7', px: 32 },
  { token: '--ak-space-8', px: 40 },
  { token: '--ak-space-9', px: 48 },
  { token: '--ak-space-10', px: 64 },
];

export const RADIUS_STEPS: readonly { token: string; px: string; role: string }[] = [
  { token: '--ak-radius-panel', px: '24 px', role: 'Panel de página o sección' },
  { token: '--ak-radius-card', px: '16 px', role: 'Bloque interno de contenido' },
  { token: '--ak-radius-control', px: '12 px', role: 'Botones, campos y filas' },
  { token: '--ak-radius-pill', px: '999 px', role: 'Pastillas de estado y chips' },
];

export const ELEVATION_STEPS: readonly { token: string; spec: string; usage: string }[] = [
  { token: '--ak-shadow-0', spec: 'none', usage: 'Nivel base separado por borde sutil' },
  { token: '--ak-shadow-1', spec: '0 1px 2px rgba(28,17,53,.06)', usage: 'Paneles principales sobre fondo paper' },
  { token: '--ak-shadow-pop', spec: '0 12px 32px rgba(28,17,53,.16)', usage: 'Solo diálogos, menús y popovers' },
];

export const FICTIONAL_PATIENTS: readonly PatientItem[] = [
  { id: 'pac-1', name: 'Nico Prueba', area: 'Habla y articulación', nextTime: '09:40' },
  { id: 'pac-2', name: 'Lucía Demo', area: 'Lenguaje expresivo', nextTime: '10:20' },
  { id: 'pac-3', name: 'Mateo Ficticio', area: 'Fluidez del habla', nextTime: '11:30' },
  { id: 'pac-4', name: 'Sofía Ejemplo', area: 'Motricidad orofacial', nextTime: '15:00' },
];

export const FICTIONAL_APPOINTMENTS: readonly AppointmentItem[] = [
  {
    id: 'cit-1',
    time: '08:00',
    patient: 'Nico Prueba',
    reason: 'Seguimiento de fonema /r/',
    modality: 'Presencial',
    status: 'completada',
    statusLabel: 'Completada',
  },
  {
    id: 'cit-2',
    time: '09:40',
    patient: 'Lucía Demo',
    reason: 'Evaluación de lenguaje expresivo',
    modality: 'Virtual (Google Meet)',
    status: 'en_curso',
    statusLabel: 'En curso',
  },
  {
    id: 'cit-3',
    time: '10:20',
    patient: 'Mateo Ficticio',
    reason: 'Sesión de fluidez',
    modality: 'Presencial',
    status: 'pendiente',
    statusLabel: 'Pendiente de firma',
  },
  {
    id: 'cit-4',
    time: '11:30',
    patient: 'Sofía Ejemplo',
    reason: 'Revisión orofacial',
    modality: 'Virtual (Google Meet)',
    status: 'reprogramada',
    statusLabel: 'Reprogramada',
  },
];

export const INITIAL_SUPPORT_MESSAGES: readonly SupportMessage[] = [
  {
    id: 'msg-1',
    visibility: 'public',
    author: 'Valeria Soporte',
    time: 'Hoy a las 09:15',
    body: 'Hemos verificado los permisos de micrófono de tu navegador. Por favor confirma si la prueba de audio en Configuración ya detecta señal.',
  },
  {
    id: 'msg-2',
    visibility: 'internal',
    author: 'Diego Técnico',
    time: 'Hoy a las 09:22',
    body: 'El registro muestra un bloqueo de permisos en Safari 17 tras actualizar iOS. Mantener en seguimiento hasta que la familia confirme la prueba local.',
  },
];

export const SELF_SUFFICIENCY_SCALE = [
  { level: 1, label: 'Apoyo continuo del especialista' },
  { level: 2, label: 'Requiere guía frecuente' },
  { level: 3, label: 'Logra la tarea con apoyo visual' },
  { level: 4, label: 'Independiente con apoyo verbal mínimo' },
  { level: 5, label: 'Autónomo en toda la actividad' },
];

export function getAppointmentStatusStyle(status: AppointmentItem['status']): {
  bg: string;
  border: string;
  fg: string;
  Icon: StatusItem['Icon'];
} {
  switch (status) {
    case 'completada':
      return { bg: 'var(--ak-success-bg)', border: 'var(--ak-success-border)', fg: 'var(--ak-success-fg)', Icon: CircleCheck };
    case 'pendiente':
      return { bg: 'var(--ak-warning-bg)', border: 'var(--ak-warning-border)', fg: 'var(--ak-warning-fg)', Icon: TriangleAlert };
    case 'en_curso':
    case 'reprogramada':
      return { bg: 'var(--ak-info-bg)', border: 'var(--ak-info-border)', fg: 'var(--ak-info-fg)', Icon: Info };
  }
}
