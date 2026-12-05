import { pool } from '../../core/database.js';
import { settings } from '../../core/config.js';
import { WhatsAppService, type WhatsAppSendResult } from '../../infrastructure/whatsapp/whatsapp.service.js';
import { adminService } from '../admin/services/admin.service.js';
import { maskEmail } from './whatsapp.bot.js';
import { DecolectaService } from '../../infrastructure/decolecta/decolecta.service.js';
import { GmailService, type MailSendResult } from '../../infrastructure/mailer/gmail.service.js';
import { registrarAuditoria } from '../../core/audit/audit.service.js';

export const SOLICITUD_ESTADOS = ['PENDIENTE', 'PROCESANDO', 'APROBADA', 'RECHAZADA'] as const;
export type SolicitudEstado = (typeof SOLICITUD_ESTADOS)[number];
export type DniVerificacionEstado = 'COINCIDE' | 'NO_COINCIDE' | 'NO_ENCONTRADO' | 'NO_CONFIGURADO' | 'ERROR';

export type AvisoWhatsAppEstado = 'ENVIADO' | 'NO_CONFIGURADO' | 'ERROR' | 'FUERA_DE_VENTANA' | 'OMITIDO';

export interface SolicitudAcceso {
  id_solicitud: number;
  /** NULL cuando la solicitud aprobada se anonimizó por retención (V192). */
  telefono: string | null;
  nombres: string | null;
  apellidos: string | null;
  dni: string | null;
  email: string | null;
  estado: SolicitudEstado;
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

export interface ResultadoSolicitud {
  message: string;
  solicitud: SolicitudAcceso;
  correo_bienvenida?: string | null;
  aviso_whatsapp?: AvisoWhatsAppEstado;
  /** Estado del correo con el motivo de rechazo (solo al rechazar). */
  correo_rechazo?: MailSendResult['status'];
}

const WINDOW_MS = 24 * 60 * 60 * 1000;
/** Longitud de tutores.telefono en docker/init.sql: varchar(12). */
const TUTOR_PHONE_MAX = 12;

export function httpError(status: number, message: string): Error {
  return Object.assign(new Error(message), { status });
}

function requireNombresApellidos(s: SolicitudAcceso): { nombres: string; apellidos: string } {
  if (!s.nombres || !s.apellidos) {
    throw httpError(409, 'La solicitud no tiene nombres y apellidos vigentes.');
  }
  return { nombres: s.nombres, apellidos: s.apellidos };
}

function requireDatosContacto(s: SolicitudAcceso): { nombres: string; apellidos: string; email: string } {
  const { nombres, apellidos } = requireNombresApellidos(s);
  if (!s.email) {
    throw httpError(409, 'La solicitud no tiene datos de contacto vigentes.');
  }
  return { nombres, apellidos, email: s.email };
}

function toSolicitud(row: Record<string, unknown>): SolicitudAcceso {
  const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : v == null ? null : String(v));
  return {
    id_solicitud: Number(row.id_solicitud),
    telefono: row.telefono == null ? null : String(row.telefono),
    nombres: row.nombres == null ? null : String(row.nombres),
    apellidos: row.apellidos == null ? null : String(row.apellidos),
    dni: row.dni == null ? null : String(row.dni),
    email: row.email == null ? null : String(row.email),
    estado: row.estado as SolicitudEstado,
    consentimiento_en: iso(row.consentimiento_en) as string,
    id_usuario_creado: row.id_usuario_creado == null ? null : Number(row.id_usuario_creado),
    revisado_por: row.revisado_por == null ? null : Number(row.revisado_por),
    revisado_en: iso(row.revisado_en),
    correo_estado: row.correo_estado == null ? null : String(row.correo_estado),
    aviso_whatsapp_estado: row.aviso_whatsapp_estado == null ? null : String(row.aviso_whatsapp_estado),
    motivo_rechazo: row.motivo_rechazo == null ? null : String(row.motivo_rechazo),
    dni_verificacion_estado: (row.dni_verificacion_estado as DniVerificacionEstado | null) ?? null,
    dni_verificado_en: iso(row.dni_verificado_en),
    ultimo_mensaje_en: iso(row.ultimo_mensaje_en) as string,
    creado_en: iso(row.creado_en) as string,
  };
}

function inWindow(lastMessageAt: string): boolean {
  return Date.now() - new Date(lastMessageAt).getTime() < WINDOW_MS;
}

function avisoFrom(result: WhatsAppSendResult): AvisoWhatsAppEstado {
  return result.status;
}

/** Envía texto dentro de la ventana de 24 h; fuera de ella, la plantilla si existe. */
async function notify(
  solicitud: SolicitudAcceso,
  text: string,
  template?: { name: string; params: string[] },
): Promise<AvisoWhatsAppEstado> {
  const telefono = solicitud.telefono;
  if (!telefono) return 'OMITIDO'; // anonimizada por retención: ya no hay a quién escribir
  if (inWindow(solicitud.ultimo_mensaje_en)) {
    return avisoFrom(await WhatsAppService.sendText(telefono, text));
  }
  if (template?.name) {
    return avisoFrom(
      await WhatsAppService.sendTemplate(telefono, template.name, settings.WHATSAPP_TEMPLATE_LANG, template.params),
    );
  }
  return 'FUERA_DE_VENTANA';
}

export async function listarSolicitudes(estado?: string): Promise<{ items: SolicitudAcceso[]; total: number }> {
  const params: unknown[] = [];
  let where = '';
  if (estado) {
    params.push(estado);
    where = 'WHERE estado = $1';
  }
  const res = await pool.query(
    `SELECT * FROM public.solicitudes_acceso_familia ${where} ORDER BY creado_en DESC, id_solicitud DESC LIMIT 200;`,
    params,
  );
  const items = res.rows.map(toSolicitud);
  return { items, total: items.length };
}

async function conflictOrMissing(id: number, conflictMessage: string): Promise<Error> {
  const exists = await pool.query(`SELECT 1 FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`, [id]);
  return exists.rowCount ? httpError(409, conflictMessage) : httpError(404, 'Solicitud no encontrada.');
}

export async function aprobarSolicitud(id: number, adminId: number): Promise<ResultadoSolicitud> {
  // Claim atómico: solo una petición pasa de PENDIENTE a PROCESANDO.
  const claim = await pool.query(
    `UPDATE public.solicitudes_acceso_familia SET estado = 'PROCESANDO'
      WHERE id_solicitud = $1 AND estado = 'PENDIENTE' RETURNING *;`,
    [id],
  );
  if (claim.rowCount === 0) throw await conflictOrMissing(id, 'La solicitud ya fue procesada.');
  const claimed = toSolicitud(claim.rows[0]);

  let datosContacto: { nombres: string; apellidos: string; email: string };
  try {
    datosContacto = requireDatosContacto(claimed);
  } catch (err) {
    await pool.query(
      `UPDATE public.solicitudes_acceso_familia SET estado = 'PENDIENTE' WHERE id_solicitud = $1 AND estado = 'PROCESANDO';`,
      [id],
    );
    throw err;
  }

  let created: Awaited<ReturnType<typeof adminService.crearPadre>>;
  try {
    created = await adminService.crearPadre({
      nombres: datosContacto.nombres,
      apellidos: datosContacto.apellidos,
      email: datosContacto.email,
      telefono: claimed.telefono && claimed.telefono.length <= TUTOR_PHONE_MAX ? claimed.telefono : undefined,
    }, adminId);
  } catch (err) {
    await pool.query(
      `UPDATE public.solicitudes_acceso_familia SET estado = 'PENDIENTE' WHERE id_solicitud = $1 AND estado = 'PROCESANDO';`,
      [id],
    );
    const dbError = err as { code?: string; constraint?: string } | null;
    if (dbError?.code === '23505' && dbError.constraint === 'usuarios_email_key') {
      throw httpError(409, 'Ya existe una cuenta con ese correo.');
    }
    throw err;
  }

  const correo = (created.correo_bienvenida ?? null) as string | null;
  const idUsuario = Number((created.cuenta as Record<string, unknown>).id_usuario);

  const approved = await pool.query(
    `UPDATE public.solicitudes_acceso_familia
        SET estado = 'APROBADA', id_usuario_creado = $2, revisado_por = $3, revisado_en = now(), correo_estado = $4
      WHERE id_solicitud = $1 RETURNING *;`,
    [id, idUsuario, adminId, correo],
  );
  let solicitud = toSolicitud(approved.rows[0]);

  // Solo se avisa a la familia si el correo realmente salió.
  let aviso: AvisoWhatsAppEstado = 'OMITIDO';
  if (correo === 'ENVIADO') {
    const masked = maskEmail(datosContacto.email);
    const text =
      `¡Buenas noticias! Aprobamos tu solicitud. Te enviamos a tu correo (${masked}) el enlace para activar tu cuenta ` +
      'y crear tu contraseña. El enlace vence en 2 horas. 💜';
    aviso = await notify(solicitud, text, {
      name: settings.WHATSAPP_TEMPLATE_ACTIVACION,
      params: [datosContacto.nombres, masked],
    });
  }
  const saved = await pool.query(
    `UPDATE public.solicitudes_acceso_familia SET aviso_whatsapp_estado = $2 WHERE id_solicitud = $1 RETURNING *;`,
    [id, aviso],
  );
  solicitud = toSolicitud(saved.rows[0]);

  await registrarAuditoria(
    pool,
    {
      idUsuarioActor: adminId,
      tabla: 'solicitudes_acceso_familia',
      entidad: String(id),
      accion: 'APROBAR',
      detalle: {
        id_solicitud: id,
        id_usuario_creado: idUsuario,
        estado: 'APROBADA',
      },
    },
    false
  );

  const message =
    correo === 'ENVIADO'
      ? 'Solicitud aprobada. La cuenta se creó y el enlace de activación se envió al correo.'
      : 'Solicitud aprobada y cuenta creada, pero el correo de activación NO salió. Usa el reenvío de activación para enviarlo.';
  return { message, solicitud, correo_bienvenida: correo, aviso_whatsapp: aviso };
}

export async function rechazarSolicitud(id: number, adminId: number, motivo: string): Promise<ResultadoSolicitud> {
  const found = await pool.query(`SELECT * FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`, [id]);
  if (!found.rowCount) throw httpError(404, 'Solicitud no encontrada.');
  const current = toSolicitud(found.rows[0]);
  if (current.estado !== 'PENDIENTE') throw httpError(409, 'La solicitud ya fue procesada.');
  const datosContacto = requireDatosContacto(current);

  const updated = await pool.query(
    `UPDATE public.solicitudes_acceso_familia
        SET estado = 'RECHAZADA', revisado_por = $2, revisado_en = now(), motivo_rechazo = $3
      WHERE id_solicitud = $1 AND estado = 'PENDIENTE' RETURNING *;`,
    [id, adminId, motivo],
  );
  if (updated.rowCount === 0) throw await conflictOrMissing(id, 'La solicitud ya fue procesada.');
  let solicitud = toSolicitud(updated.rows[0]);
  const motivoLimpio = motivo.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim();

  const telefono = solicitud.telefono;
  const aviso: AvisoWhatsAppEstado = !telefono
    ? 'OMITIDO'
    : inWindow(solicitud.ultimo_mensaje_en)
    ? avisoFrom(
        await WhatsAppService.sendText(
          telefono,
          'Hola. Revisamos tu solicitud de acceso a Ashakids y por ahora no pudimos aprobarla. ' +
            `Motivo: ${motivoLimpio.replace(/[.!?…]+\s*$/u, '')}. ` +
            'Si crees que es un error, comunícate con el equipo de Ashakids.',
        ),
      )
    : 'FUERA_DE_VENTANA';

  // El correo llega siempre, también fuera de la ventana de 24 h de WhatsApp.
  const correo = await GmailService.sendAccessRequestRejectionEmail({
    to: datosContacto.email,
    name: datosContacto.nombres,
    motivo: motivoLimpio,
  })
    .then((result) => result.status)
    .catch(() => 'FALLO' as const);

  const saved = await pool.query(
    `UPDATE public.solicitudes_acceso_familia SET aviso_whatsapp_estado = $2, correo_estado = $3
      WHERE id_solicitud = $1 RETURNING *;`,
    [id, aviso, correo],
  );
  solicitud = toSolicitud(saved.rows[0]);

  await registrarAuditoria(
    pool,
    {
      idUsuarioActor: adminId,
      tabla: 'solicitudes_acceso_familia',
      entidad: String(id),
      accion: 'RECHAZAR',
      detalle: {
        id_solicitud: id,
        estado: 'RECHAZADA',
        motivo: 'motivo registrado',
      },
    },
    false
  );

  const message =
    correo === 'ENVIADO' || aviso === 'ENVIADO'
      ? 'Solicitud rechazada. Se avisó a la familia con el motivo.'
      : 'Solicitud rechazada, pero no se pudo avisar a la familia (correo y WhatsApp no disponibles).';
  return { message, solicitud, aviso_whatsapp: aviso, correo_rechazo: correo };
}

export async function verificarDniSolicitud(id: number, adminId?: number) {
  const found = await pool.query(`SELECT * FROM public.solicitudes_acceso_familia WHERE id_solicitud = $1;`, [id]);
  if (!found.rowCount) throw httpError(404, 'Solicitud no encontrada.');
  const solicitud = toSolicitud(found.rows[0]);
  if (solicitud.estado !== 'PENDIENTE') throw httpError(409, 'La solicitud ya fue procesada.');
  const dni = solicitud.dni;
  if (!dni) throw httpError(409, 'La solicitud no tiene un DNI que verificar.');
  const { nombres: nombresSolicitud, apellidos: apellidosSolicitud } = requireNombresApellidos(solicitud);

  let estado: DniVerificacionEstado = 'NO_CONFIGURADO';
  let nombreReniec: string | undefined;
  if (DecolectaService.isConfigured()) {
    try {
      const result = await DecolectaService.consultarDni(dni);
      if (result.success && result.data) {
        const normalizar = (valor: string) => valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().trim().replace(/\s+/g, ' ');
        const nombres = normalizar(nombresSolicitud).split(' ');
        const nombresReniec = normalizar(result.data.nombres).split(' ');
        const apellidos = normalizar(apellidosSolicitud);
        const apellidosReniec = normalizar(result.data.apellidos);
        // Se exige el primer nombre y todos los apellidos en el mismo orden; no se infiere identidad por coincidencias parciales.
        estado = nombres[0] && nombres[0] === nombresReniec[0] && apellidos && apellidos === apellidosReniec ? 'COINCIDE' : 'NO_COINCIDE';
        nombreReniec = result.data.nombreCompleto;
      } else if (result.code === 'NOT_CONFIGURED') {
        estado = 'NO_CONFIGURADO';
      } else {
        estado = result.code === 'NOT_FOUND' ? 'NO_ENCONTRADO' : 'ERROR';
      }
    } catch {
      estado = 'ERROR';
    }
  }
  const saved = await pool.query(
    `UPDATE public.solicitudes_acceso_familia SET dni_verificacion_estado = $2, dni_verificado_en = now()
     WHERE id_solicitud = $1 AND estado = 'PENDIENTE' RETURNING *;`, [id, estado],
  );
  if (!saved.rowCount) throw await conflictOrMissing(id, 'La solicitud ya fue procesada.');
  const actualizada = toSolicitud(saved.rows[0]);

  await registrarAuditoria(
    pool,
    {
      idUsuarioActor: adminId ?? null,
      tabla: 'solicitudes_acceso_familia',
      entidad: String(id),
      accion: 'VERIF_DNI',
      detalle: {
        id_solicitud: id,
        estado_verificacion: estado,
      },
    },
    false
  );

  return { estado, verificado_en: actualizada.dni_verificado_en, ...(nombreReniec ? { nombre_reniec: nombreReniec } : {}), solicitud: actualizada };
}
