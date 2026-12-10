export type SafeAuditPrimitive = string | boolean | null;

export interface SafeAuditChange {
  campo: string;
  etiqueta: string;
  anterior: SafeAuditPrimitive;
  nuevo: SafeAuditPrimitive;
  solo_campo_modificado?: true;
}

type FieldKind = 'role' | 'boolean' | 'enum_status';

interface AllowedFieldSpec {
  campo: string;
  etiqueta: string;
  kind: FieldKind;
}

const ALLOWED_ROLES = new Set(['ADMIN', 'TERAPEUTA', 'PADRE', 'SOPORTE_TECNICO']);
const ENUM_STATUS_REGEX = /^[A-Z0-9_]{1,32}$/;

const TABLE_MODIFIED_FIELD_LABELS: Record<string, ReadonlyMap<string, string>> = {
  usuarios: new Map<string, string>([
    ['nombres', 'Nombres'],
    ['apellidos', 'Apellidos'],
    ['email', 'Correo electrónico'],
    ['activo', 'Estado activo'],
  ]),
  tutores: new Map<string, string>([
    ['parentesco', 'Parentesco'],
    ['telefono', 'Teléfono'],
    ['direccion', 'Dirección'],
  ]),
  terapeutas: new Map<string, string>([
    ['especialidad', 'Especialidad'],
    ['anios_experiencia', 'Años de experiencia'],
    ['idiomas', 'Idiomas'],
  ]),
};

const TABLE_ALLOWLIST: Record<string, readonly AllowedFieldSpec[]> = {
  usuarios: [
    { campo: 'rol', etiqueta: 'Rol', kind: 'role' },
    { campo: 'nuevo_rol', etiqueta: 'Nuevo rol', kind: 'role' },
    { campo: 'activo', etiqueta: 'Estado activo', kind: 'boolean' },
    { campo: 'estado_cuenta', etiqueta: 'Estado de cuenta', kind: 'enum_status' },
    { campo: 'estado_envio', etiqueta: 'Estado de envío', kind: 'enum_status' },
  ],
  tutores: [],
  terapeutas: [],
  usuario_roles: [
    { campo: 'rol', etiqueta: 'Rol', kind: 'role' },
    { campo: 'nuevo_rol', etiqueta: 'Nuevo rol', kind: 'role' },
  ],
  solicitudes_acceso_familia: [
    { campo: 'estado', etiqueta: 'Estado de solicitud', kind: 'enum_status' },
  ],
  incidencias: [
    { campo: 'estado', etiqueta: 'Estado de incidencia', kind: 'enum_status' },
  ],
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeAllowedValue(value: unknown, kind: FieldKind): SafeAuditPrimitive {
  if (value === null || value === undefined) {
    return null;
  }

  if (kind === 'boolean') {
    return typeof value === 'boolean' ? value : null;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (kind === 'role') {
    const upper = trimmed.toUpperCase();
    return ALLOWED_ROLES.has(upper) ? upper : null;
  }

  // enum_status: short uppercase/underscore/digit token only
  return ENUM_STATUS_REGEX.test(trimmed) ? trimmed : null;
}

/**
 * Proyecta únicamente diferencias operativas seguras a partir de una allowlist por tabla.
 * Nunca recorre objetos anidados ni expone PII, texto libre o datos clínicos.
 */
export function projectSafeAuditChanges(
  nombreTabla: string,
  datosAnteriores: unknown,
  datosNuevos: unknown
): SafeAuditChange[] {
  const specs = TABLE_ALLOWLIST[nombreTabla];
  if (!specs) {
    return [];
  }

  const prevObj = isPlainRecord(datosAnteriores) ? datosAnteriores : null;
  const nextObj = isPlainRecord(datosNuevos) ? datosNuevos : null;

  if (!prevObj && !nextObj) {
    return [];
  }

  const changes: SafeAuditChange[] = [];

  for (const spec of specs) {
    const anterior = prevObj ? sanitizeAllowedValue(prevObj[spec.campo], spec.kind) : null;
    const nuevo = nextObj ? sanitizeAllowedValue(nextObj[spec.campo], spec.kind) : null;

    if (anterior === null && nuevo === null) {
      continue;
    }
    if (anterior === nuevo) {
      continue;
    }

    changes.push({
      campo: spec.campo,
      etiqueta: spec.etiqueta,
      anterior,
      nuevo,
    });
  }

  const modifiedLabels = TABLE_MODIFIED_FIELD_LABELS[nombreTabla];
  if (modifiedLabels && nextObj && Array.isArray(nextObj.campos_modificados)) {
    const seenFields = new Set(changes.map(c => c.campo));
    for (const rawField of nextObj.campos_modificados) {
      if (typeof rawField !== 'string') {
        continue;
      }
      const etiqueta = modifiedLabels.get(rawField);
      if (!etiqueta || seenFields.has(rawField)) {
        continue;
      }
      seenFields.add(rawField);
      changes.push({
        campo: rawField,
        etiqueta,
        anterior: null,
        nuevo: null,
        solo_campo_modificado: true,
      });
    }
  }

  return changes;
}
