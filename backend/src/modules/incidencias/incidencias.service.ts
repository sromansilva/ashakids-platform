import { pool } from '../../core/database.js';
import type { AuthenticatedUser } from '../../core/middleware/auth.middleware.js';
import { notasRepository } from './infrastructure/notas.repository.js';
import { estadosIncidencia, normalizarEstadoPersistido, type EstadoIncidencia } from './domain/estado.js';

export function assertReaperturaPermitida(inc: { estado: string; fecha_actualizacion: Date | string | null; fecha_creacion: Date | string }, estado: string) {
  if (normalizarEstadoPersistido(inc.estado) === 'RESUELTA' && estado !== 'RESUELTA' && Date.now() - new Date(inc.fecha_actualizacion || inc.fecha_creacion).getTime() > 2 * 24 * 60 * 60 * 1000) {
    throw Object.assign(new Error('No es posible revocar una incidencia resuelta hace más de 2 días.'), { status: 400 });
  }
}

const therapistIncidentTypes = new Set([
  'Seguimiento Terapéutico',
  'Sesiones y Citas',
  'Mundo ASHA',
  'Paciente / Agenda',
]);
const technicalIncidentTypes = new Set([
  'Funcional', 'Visual / Diseño', 'Carga / Rendimiento', 'Error de datos', 'Soporte de Plataforma',
]);
const permissionIncidentTypes = new Set([
  'Cuentas y Permisos',
  'Seguridad y Acceso',
  'Acceso a pacientes asignados',
  'Acceso a agenda y sesiones',
  'Permisos para reportes clínicos',
  'Acceso a herramientas terapéuticas',
]);
const informationIncidentTypes = new Set([
  'Información de Perfil', 'Paciente / Agenda', 'Seguimiento Terapéutico', 'Sesiones y Citas', 'Mundo ASHA', 'Otro',
]);
const categoryIncidentTypes = new Set([
  'Problemas técnicos', 'Problemas de permisos', 'Problemas de información',
]);

export interface IncidenciaItem {
  id_incidencia: number;
  ticket: string;
  tipo: string;
  titulo: string;
  descripcion: string;
  solicitante: string;
  rol_solicitante: string;
  area_destino: 'ADMINISTRACION' | 'TERAPEUTA' | 'SOPORTE_TECNICO';
  responsable: string;
  id_terapeuta: number | null;
  terapeuta_nombre?: string | null;
  prioridad: number;
  prioridad_texto: 'BAJA' | 'MEDIA' | 'ALTA';
  estado: EstadoIncidencia;
  envio_id?: string | null;
  es_prueba: boolean;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface IncidenciaAdminItem extends IncidenciaItem {
  usuario: string;
  rol: string;
}

export interface CreateIncidenciaDTO {
  tipo: string;
  titulo?: string;
  descripcion: string;
  area_destino?: 'ADMINISTRACION' | 'TERAPEUTA' | 'SOPORTE_TECNICO';
  id_terapeuta?: number | null;
  envio_id?: string;
}

export class IncidenciasService {
  async notas(id: number, user: AuthenticatedUser) {
    await this.obtenerPorId(id, user);
    return notasRepository.listar(id, false);
  }

  async responderNotaAdmin(id: number, contenido: unknown, user: AuthenticatedUser) {
    const esAdmin = user?.rol === 'ADMIN' || user?.roles?.includes('ADMIN');
    if (!esAdmin || !Number.isSafeInteger(user?.id_usuario) || user.id_usuario < 1) {
      throw Object.assign(new Error('Solo Administración puede responder por esta vía.'), { status: 403 });
    }

    if (typeof contenido !== 'string') {
      throw Object.assign(new Error('El contenido de la nota debe tener entre 1 y 4000 caracteres.'), { status: 400 });
    }
    const trimmed = contenido.trim();
    if (trimmed.length < 1 || trimmed.length > 4000) {
      throw Object.assign(new Error('El contenido de la nota debe tener entre 1 y 4000 caracteres.'), { status: 400 });
    }

    const res = await pool.query(
      'SELECT id_incidencia, id_usuario, rol_solicitante, area_destino FROM public.incidencias WHERE id_incidencia = $1;',
      [id]
    );
    if (res.rows.length === 0) {
      throw Object.assign(new Error('Incidencia no encontrada.'), { status: 404 });
    }

    const r = res.rows[0];
    const hasSoporteRemitente =
      r.id_usuario !== null &&
      r.id_usuario !== undefined &&
      Number.isSafeInteger(Number(r.id_usuario)) &&
      Number(r.id_usuario) > 0;

    if (!hasSoporteRemitente || r.rol_solicitante !== 'SOPORTE_TECNICO' || r.area_destino !== 'ADMINISTRACION') {
      throw Object.assign(
        new Error('Solo se puede responder a solicitudes escaladas por soporte técnico a Administración.'),
        { status: 403 }
      );
    }

    return notasRepository.agregar(id, user.id_usuario, trimmed, false);
  }
  /**
   * Clasifica automáticamente el área de destino según el rol, tipo, área explícita y descripción
   */
  clasificarDestinatario(
    rolSolicitante: string,
    tipo: string,
    descripcion: string,
    idTerapeuta?: number | null,
    areaDestino?: 'ADMINISTRACION' | 'TERAPEUTA' | 'SOPORTE_TECNICO'
  ): { area_destino: 'ADMINISTRACION' | 'TERAPEUTA' | 'SOPORTE_TECNICO'; responsable: string; id_terapeuta: number | null } {
    const destino = (area: 'ADMINISTRACION' | 'TERAPEUTA' | 'SOPORTE_TECNICO', terapeutaId: number | null = null) => ({
      area_destino: area,
      responsable: area === 'SOPORTE_TECNICO' ? 'soporte_tecnico' : area === 'TERAPEUTA' ? 'terapeuta' : 'admin',
      id_terapeuta: area === 'TERAPEUTA' ? terapeutaId : null,
    });

    // Soporte solo puede escalar permisos/acceso a Administración. El alta
    // valida la variedad permitida antes de llegar a esta clasificación.
    if (rolSolicitante === 'SOPORTE_TECNICO') {
      return permissionIncidentTypes.has(tipo) || tipo === 'Problemas de permisos'
        ? destino('ADMINISTRACION')
        : destino('SOPORTE_TECNICO');
    }

    // New categories are mapped on the server; client supplied destinations are ignored.
    if (tipo === 'Problemas técnicos') return destino('SOPORTE_TECNICO');
    if (tipo === 'Problemas de permisos') {
      return destino(rolSolicitante === 'ADMIN' || rolSolicitante === 'SOPORTE_TECNICO' ? 'SOPORTE_TECNICO' : 'ADMINISTRACION');
    }
    if (tipo === 'Problemas de información') {
      if (rolSolicitante === 'PADRE' && idTerapeuta) return destino('TERAPEUTA', idTerapeuta);
      return destino(rolSolicitante === 'PADRE' || rolSolicitante === 'TERAPEUTA' ? 'ADMINISTRACION' : 'SOPORTE_TECNICO');
    }

    // 0. Si se especifica un área de destino explícita válida, respetarla
    if (areaDestino === 'TERAPEUTA') {
      return destino(rolSolicitante === 'TERAPEUTA' ? 'ADMINISTRACION' : 'TERAPEUTA', idTerapeuta || null);
    }
    if (areaDestino === 'SOPORTE_TECNICO') {
      return destino('SOPORTE_TECNICO');
    }
    if (areaDestino === 'ADMINISTRACION') {
      return destino(rolSolicitante === 'ADMIN' ? 'SOPORTE_TECNICO' : 'ADMINISTRACION');
    }

    // 1. Mapeo determinista según los tipos oficiales del catálogo
    if (therapistIncidentTypes.has(tipo)) {
      if (rolSolicitante === 'PADRE') {
        return idTerapeuta ? destino('TERAPEUTA', idTerapeuta) : destino('ADMINISTRACION');
      }
      if (rolSolicitante === 'TERAPEUTA') return destino('ADMINISTRACION');
      return destino('SOPORTE_TECNICO');
    }

    const adminTypes = [...permissionIncidentTypes, 'Información de Perfil'];
    if (adminTypes.includes(tipo)) {
      return destino(rolSolicitante === 'ADMIN' ? 'SOPORTE_TECNICO' : 'ADMINISTRACION');
    }

    const techSupportTypes = [
      'Funcional',
      'Visual / Diseño',
      'Carga / Rendimiento',
      'Error de datos',
      'Soporte de Plataforma',
    ];
    if (techSupportTypes.includes(tipo)) {
      return destino('SOPORTE_TECNICO');
    }

    if (tipo === 'Otro') {
      if (idTerapeuta) {
        return destino(rolSolicitante === 'TERAPEUTA' ? 'ADMINISTRACION' : 'TERAPEUTA', idTerapeuta);
      }
      if (rolSolicitante === 'ADMIN' || rolSolicitante === 'SOPORTE_TECNICO') {
        return destino('SOPORTE_TECNICO');
      }
    }

    // Si quien envía es ADMIN, va dirigido a SOPORTE_TECNICO por defecto
    if (rolSolicitante === 'ADMIN' || rolSolicitante === 'SOPORTE_TECNICO') {
      return destino('SOPORTE_TECNICO');
    }

    const text = `${tipo} ${descripcion}`.toLowerCase();

    // 1. Detección de Soporte Técnico (errores funcionales, no carga, enlaces caídos, fallas técnicas)
    const isTechSupport =
      text.includes('no puedo abrir') ||
      text.includes('no puedo entrar') ||
      text.includes('no funciona') ||
      text.includes('no abre') ||
      text.includes('no carga') ||
      text.includes('no guarda') ||
      text.includes('no puedo ver') ||
      text.includes('no puedo enviar') ||
      text.includes('error') ||
      text.includes('bug') ||
      text.includes('enlace de la sesión') ||
      text.includes('recordatorios de las sesiones no están llegando') ||
      text.includes('fallo') ||
      text.includes('pantalla') ||
      tipo === 'Soporte de Plataforma' ||
      tipo === 'Funcional' ||
      tipo === 'Carga / Rendimiento' ||
      tipo === 'Visual / Diseño';

    // 2. Detección de Administración (cuentas, contraseñas, permisos, accesos administrativos, seguridad)
    const isAdmin =
      text.includes('contraseña') ||
      text.includes('password') ||
      text.includes('ingreso a mi cuenta que no reconozco') ||
      text.includes('seguridad') ||
      text.includes('correo institucional') ||
      text.includes('actualizar teléfono') ||
      text.includes('dirección de domicilio') ||
      text.includes('crear y habilitar la cuenta') ||
      text.includes('habilitar permisos') ||
      text.includes('revocar') ||
      text.includes('desactivar el acceso') ||
      text.includes('desactivar una cuenta') ||
      text.includes('agregar un segundo hijo') ||
      text.includes('descripción profesional') ||
      tipo === 'Seguridad y Acceso' ||
      tipo === 'Cuentas y Permisos' ||
      tipo === 'Información de Perfil';

    // 3. Detección de Terapeuta (sesiones, seguimiento clínico, ejercicios en casa, Mundo ASHA orientación)
    const isTherapist =
      idTerapeuta ||
      text.includes('ejercicios') ||
      text.includes('reporte de la última sesión') ||
      text.includes('reportes evolutivos') ||
      text.includes('objetivos trabajados') ||
      text.includes('avances observados') ||
      text.includes('cambiar la fecha de la sesión') ||
      text.includes('inconveniente de horario') ||
      text.includes('actividad que indicaron') ||
      text.includes('continuar la terapia') ||
      text.includes('mundo asha') ||
      text.includes('terapeuta') ||
      tipo === 'Seguimiento Terapéutico' ||
      tipo === 'Sesiones y Citas' ||
      tipo === 'Mundo ASHA' ||
      tipo === 'Paciente / Agenda';

    if (isTechSupport && !isTherapist && !isAdmin) {
      return destino('SOPORTE_TECNICO');
    }

    if (isAdmin && !isTechSupport) {
      return destino(rolSolicitante === 'ADMIN' ? 'SOPORTE_TECNICO' : 'ADMINISTRACION');
    }

    if (isTherapist && !isTechSupport) {
      return destino(rolSolicitante === 'TERAPEUTA' ? 'ADMINISTRACION' : 'TERAPEUTA', idTerapeuta || null);
    }

    // Si tiene terapeuta explícito asignado
    if (idTerapeuta) {
      return destino(rolSolicitante === 'TERAPEUTA' ? 'ADMINISTRACION' : 'TERAPEUTA', idTerapeuta);
    }

    // Default: si es de plataforma -> SOPORTE_TECNICO; si es de gestión -> ADMINISTRACION
    if (isTechSupport) {
      return destino('SOPORTE_TECNICO');
    }
    return destino(rolSolicitante === 'ADMIN' ? 'SOPORTE_TECNICO' : 'ADMINISTRACION');
  }

  calcularPrioridad(solicitud: string, tipo: string): number {
    const text = `${tipo} ${solicitud}`.toLowerCase();
    if (
      text.includes('urgente') ||
      text.includes('hoy') ||
      text.includes('seguridad') ||
      text.includes('no reconozco') ||
      text.includes('no pude conectarme') ||
      text.includes('bloquead')
    ) {
      return 3; // ALTA
    }
    if (text.includes('consulta') || text.includes('información') || text.includes('procedimiento')) {
      return 1; // BAJA
    }
    return 2; // MEDIA
  }

  prioridadTexto(p: number): 'BAJA' | 'MEDIA' | 'ALTA' {
    if (p >= 3) return 'ALTA';
    if (p === 1) return 'BAJA';
    return 'MEDIA';
  }

  async crear(
    userId: number,
    rol: string,
    solicitanteNombre: string,
    data: CreateIncidenciaDTO
  ): Promise<IncidenciaItem> {
    const solicitud = data.descripcion || data.titulo || '';
    const tipo = data.tipo || 'Consulta General';
    const allowedTypes = rol === 'PADRE'
      ? new Set([...technicalIncidentTypes, ...permissionIncidentTypes, ...informationIncidentTypes, ...categoryIncidentTypes])
      : rol === 'TERAPEUTA'
        ? new Set([...technicalIncidentTypes, ...permissionIncidentTypes, 'Problemas técnicos', 'Problemas de permisos'])
        : rol === 'ADMIN'
          ? new Set([...technicalIncidentTypes, 'Problemas técnicos'])
          : permissionIncidentTypes;
    const knownTypes = new Set([...technicalIncidentTypes, ...permissionIncidentTypes, ...informationIncidentTypes, ...categoryIncidentTypes]);
    if ((rol === 'SOPORTE_TECNICO' || knownTypes.has(tipo)) && !allowedTypes.has(tipo)) {
      throw Object.assign(new Error('Esta variedad de incidencia no está disponible para tu rol.'), { status: 400 });
    }
    let terapeutaRelacionado: number | null = null;
    if (rol === 'PADRE' && therapistIncidentTypes.has(tipo)) {
      const relacionados = await this.obtenerTerapeutasRelacionados(userId);
      terapeutaRelacionado = relacionados.previos[0]?.id_terapeuta ?? null;
    }
    let clasif = this.clasificarDestinatario(
      rol,
      tipo,
      solicitud,
      rol === 'PADRE' ? terapeutaRelacionado : data.id_terapeuta,
      rol === 'PADRE' ? undefined : data.area_destino
    );
    if (rol === 'PADRE' && clasif.area_destino === 'TERAPEUTA' && !clasif.id_terapeuta) {
      clasif = { area_destino: 'ADMINISTRACION', responsable: 'admin', id_terapeuta: null };
    }
    const prioridad = this.calcularPrioridad(solicitud, tipo);

    try {
      // Si rol es TERAPEUTA o destino es TERAPEUTA, gestionar id_terapeuta
      let id_ter = clasif.area_destino === 'TERAPEUTA' ? clasif.id_terapeuta : null;
      if (rol !== 'PADRE' && clasif.area_destino === 'TERAPEUTA' && !id_ter) {
        const terRow = await pool.query('SELECT id_terapeuta FROM terapeutas LIMIT 1;');
        id_ter = terRow.rows.length > 0 ? terRow.rows[0].id_terapeuta : null;
      }

      const res = await pool.query(
        `INSERT INTO public.incidencias (
           id_usuario, tipo, solicitud, solicitante, rol_solicitante,
           responsable, area_destino, id_terapeuta, prioridad, estado,
           envio_id, es_prueba, fecha_creacion, fecha_actualizacion, titulo
         ) VALUES (
           $1, $2, $3, $4, $5,
           $6, $7, $8, $9, 'RECIBIDA',
           $10, false, NOW(), NOW(), $11
         )
         ON CONFLICT (envio_id) DO UPDATE SET 
           tipo = EXCLUDED.tipo,
           titulo = EXCLUDED.titulo,
           solicitud = EXCLUDED.solicitud,
           fecha_actualizacion = NOW()
         WHERE incidencias.id_usuario = EXCLUDED.id_usuario
         RETURNING *;`,
        [
          userId,
          tipo,
          solicitud,
          solicitanteNombre || 'Usuario AshaKids',
          rol,
          clasif.responsable,
          clasif.area_destino,
          id_ter,
          prioridad,
          data.envio_id || null,
          data.titulo?.trim() || null,
        ]
      );

      const r = res.rows[0];
      if (!r) throw Object.assign(new Error('El identificador de envío pertenece a otra solicitud.'), { status: 409 });

      // Obtener nombre del terapeuta si fue asignado
      let terapeuta_nombre = null;
      if (r.id_terapeuta) {
        const terRes = await pool.query(
          `SELECT CONCAT(u.nombres, ' ', u.apellidos) as nombre
           FROM terapeutas t
           JOIN usuarios u ON t.id_usuario = u.id_usuario
           WHERE t.id_terapeuta = $1;`,
          [r.id_terapeuta]
        );
        if (terRes.rows.length > 0) terapeuta_nombre = terRes.rows[0].nombre.trim();
      }

      return {
        id_incidencia: r.id_incidencia,
        ticket: r.ticket,
        tipo: r.tipo,
        titulo: r.titulo || r.tipo,
        descripcion: r.solicitud,
        solicitante: r.solicitante,
        rol_solicitante: r.rol_solicitante,
        area_destino: r.area_destino,
        responsable: r.responsable,
        id_terapeuta: r.id_terapeuta,
        terapeuta_nombre,
        prioridad: r.prioridad,
        prioridad_texto: this.prioridadTexto(r.prioridad),
        estado: normalizarEstadoPersistido(r.estado),
        envio_id: r.envio_id,
        es_prueba: r.es_prueba,
        fecha_creacion: new Date(r.fecha_creacion).toISOString(),
        fecha_actualizacion: new Date(r.fecha_actualizacion || r.fecha_creacion).toISOString(),
      };
    } catch (err) {
      throw err;
    }
  }

  /**
   * Historial de incidencias enviadas por el usuario autenticado
   */
  async listarMisIncidencias(userId: number): Promise<IncidenciaItem[]> {
    try {
      const res = await pool.query(
        `SELECT i.*, CONCAT(u_ter.nombres, ' ', u_ter.apellidos) as terapeuta_nombre
         FROM public.incidencias i
         LEFT JOIN public.terapeutas t ON i.id_terapeuta = t.id_terapeuta
         LEFT JOIN public.usuarios u_ter ON t.id_usuario = u_ter.id_usuario
         WHERE i.id_usuario = $1
         ORDER BY i.fecha_creacion DESC;`,
        [userId]
      );

      return res.rows.map((r) => ({
        id_incidencia: r.id_incidencia,
        ticket: r.ticket,
        tipo: r.tipo,
        titulo: r.titulo || r.tipo,
        descripcion: r.solicitud,
        solicitante: r.solicitante,
        rol_solicitante: r.rol_solicitante,
        area_destino: r.area_destino,
        responsable: r.responsable,
        id_terapeuta: r.id_terapeuta,
        terapeuta_nombre: r.terapeuta_nombre ? r.terapeuta_nombre.trim() : null,
        prioridad: r.prioridad,
        prioridad_texto: this.prioridadTexto(r.prioridad),
        estado: normalizarEstadoPersistido(r.estado),
        envio_id: r.envio_id,
        es_prueba: r.es_prueba,
        fecha_creacion: new Date(r.fecha_creacion).toISOString(),
        fecha_actualizacion: new Date(r.fecha_actualizacion || r.fecha_creacion).toISOString(),
      }));
    } catch (err) {
      throw err;
    }
  }

  /**
   * Bandeja de incidencias recibidas por el terapeuta autenticado
   */
  async listarRecibidasTerapeuta(userId: number): Promise<IncidenciaItem[]> {
    try {
      // Buscar el id_terapeuta del usuario
      const terRes = await pool.query('SELECT id_terapeuta FROM public.terapeutas WHERE id_usuario = $1;', [userId]);
      const id_terapeuta = terRes.rows.length > 0 ? terRes.rows[0].id_terapeuta : null;

      const res = await pool.query(
        `SELECT i.*, CONCAT(u_ter.nombres, ' ', u_ter.apellidos) as terapeuta_nombre
         FROM public.incidencias i
         LEFT JOIN public.terapeutas t ON i.id_terapeuta = t.id_terapeuta
         LEFT JOIN public.usuarios u_ter ON t.id_usuario = u_ter.id_usuario
         WHERE i.area_destino = 'TERAPEUTA' 
           AND (i.id_terapeuta = $1 OR i.id_usuario = $2)
         ORDER BY i.fecha_creacion DESC;`,
        [id_terapeuta, userId]
      );

      return res.rows.map((r) => ({
        id_incidencia: r.id_incidencia,
        ticket: r.ticket,
        tipo: r.tipo,
        titulo: r.titulo || r.tipo,
        descripcion: r.solicitud,
        solicitante: r.solicitante,
        rol_solicitante: r.rol_solicitante,
        area_destino: r.area_destino,
        responsable: r.responsable,
        id_terapeuta: r.id_terapeuta,
        terapeuta_nombre: r.terapeuta_nombre ? r.terapeuta_nombre.trim() : null,
        prioridad: r.prioridad,
        prioridad_texto: this.prioridadTexto(r.prioridad),
        estado: normalizarEstadoPersistido(r.estado),
        envio_id: r.envio_id,
        es_prueba: r.es_prueba,
        fecha_creacion: new Date(r.fecha_creacion).toISOString(),
        fecha_actualizacion: new Date(r.fecha_actualizacion || r.fecha_creacion).toISOString(),
      }));
    } catch (err) {
      throw err;
    }
  }

  /**
   * Bandeja de incidencias recibidas y supervisadas por Administración
   */
  async listarRecibidasAdmin(
    offset = 0,
    limit = 50
  ): Promise<{ items: IncidenciaAdminItem[]; total: number }> {
    try {
      const res = await pool.query(
        `SELECT i.*, 
                COALESCE(i.rol_solicitante, 'PADRE') as rol,
                i.solicitante as usuario,
                CONCAT(u_ter.nombres, ' ', u_ter.apellidos) as terapeuta_nombre
         FROM public.incidencias i
         JOIN public.usuarios u ON i.id_usuario = u.id_usuario
         LEFT JOIN public.terapeutas t ON i.id_terapeuta = t.id_terapeuta
         LEFT JOIN public.usuarios u_ter ON t.id_usuario = u_ter.id_usuario
         WHERE (i.area_destino IN ('ADMINISTRACION', 'SOPORTE_TECNICO', 'TERAPEUTA') OR i.area_destino IS NOT NULL)
           AND (i.rol_solicitante IN ('PADRE', 'TERAPEUTA', 'ADMIN', 'SOPORTE_TECNICO') OR i.rol_solicitante IS NOT NULL)
         ORDER BY i.fecha_creacion DESC, i.id_incidencia DESC
         LIMIT $1 OFFSET $2;`,
        [limit, offset]
      );

      const totalRes = await pool.query(
        `SELECT count(*) as total 
         FROM public.incidencias i 
         JOIN public.usuarios u ON i.id_usuario = u.id_usuario
         WHERE (i.area_destino IN ('ADMINISTRACION', 'SOPORTE_TECNICO', 'TERAPEUTA') OR i.area_destino IS NOT NULL)
           AND (i.rol_solicitante IN ('PADRE', 'TERAPEUTA', 'ADMIN', 'SOPORTE_TECNICO') OR i.rol_solicitante IS NOT NULL);`
      );
      const total = parseInt(totalRes.rows[0]?.total ?? '0', 10);

      const items: IncidenciaAdminItem[] = res.rows.map((r) => ({
        id_incidencia: r.id_incidencia,
        ticket: r.ticket,
        tipo: r.tipo,
        titulo: r.titulo || r.tipo,
        descripcion: r.solicitud || '',
        solicitante: r.solicitante,
        rol_solicitante: r.rol_solicitante,
        area_destino: r.area_destino,
        responsable: r.responsable,
        id_terapeuta: r.id_terapeuta,
        terapeuta_nombre: r.terapeuta_nombre ? r.terapeuta_nombre.trim() : null,
        prioridad: r.prioridad,
        prioridad_texto: this.prioridadTexto(r.prioridad),
        estado: normalizarEstadoPersistido(r.estado),
        envio_id: r.envio_id,
        es_prueba: r.es_prueba,
        fecha_creacion: new Date(r.fecha_creacion).toISOString(),
        fecha_actualizacion: new Date(r.fecha_actualizacion || r.fecha_creacion).toISOString(),
        usuario: (r.usuario || 'Usuario').trim(),
        rol: r.rol,
      }));

      return { items, total: Math.max(total, items.length) };
    } catch (err) {
      throw err;
    }
  }

  /**
   * Obtener detalle completo de una incidencia con control de acceso
   */
  async obtenerPorId(id: number, user: AuthenticatedUser): Promise<IncidenciaItem> {
    const res = await pool.query(
      `SELECT i.*, CONCAT(u_ter.nombres, ' ', u_ter.apellidos) as terapeuta_nombre
       FROM public.incidencias i
       LEFT JOIN public.terapeutas t ON i.id_terapeuta = t.id_terapeuta
       LEFT JOIN public.usuarios u_ter ON t.id_usuario = u_ter.id_usuario
       WHERE i.id_incidencia = $1;`,
      [id]
    );

    if (res.rows.length === 0) {
      const err = new Error('Incidencia no encontrada.');
      (err as any).status = 404;
      throw err;
    }

    const r = res.rows[0];

    // Validación de permisos estricta
    const esRemitente = r.id_usuario === user.id_usuario;
    const esAdmin = user.rol === 'ADMIN' || user.roles?.includes('ADMIN');
    let esTerapeutaAsignado = false;

    if (user.rol === 'TERAPEUTA' || user.roles?.includes('TERAPEUTA')) {
      const terRes = await pool.query('SELECT id_terapeuta FROM public.terapeutas WHERE id_usuario = $1;', [
        user.id_usuario,
      ]);
      const myTerapeutaId = terRes.rows.length > 0 ? terRes.rows[0].id_terapeuta : null;
      if (r.area_destino === 'TERAPEUTA' && (myTerapeutaId !== null && r.id_terapeuta === myTerapeutaId)) {
        esTerapeutaAsignado = true;
      }
    }

    if (!esRemitente && !esAdmin && !esTerapeutaAsignado) {
      const err = new Error('Acceso no autorizado a esta incidencia.');
      (err as any).status = 403;
      throw err;
    }

    return {
      id_incidencia: r.id_incidencia,
      ticket: r.ticket,
      tipo: r.tipo,
      titulo: r.titulo || r.tipo,
      descripcion: r.solicitud,
      solicitante: r.solicitante,
      rol_solicitante: r.rol_solicitante,
      area_destino: r.area_destino,
      responsable: r.responsable,
      id_terapeuta: r.id_terapeuta,
      terapeuta_nombre: r.terapeuta_nombre ? r.terapeuta_nombre.trim() : null,
      prioridad: r.prioridad,
      prioridad_texto: this.prioridadTexto(r.prioridad),
      estado: normalizarEstadoPersistido(r.estado),
      envio_id: r.envio_id,
      es_prueba: r.es_prueba,
      fecha_creacion: new Date(r.fecha_creacion).toISOString(),
      fecha_actualizacion: new Date(r.fecha_actualizacion || r.fecha_creacion).toISOString(),
    };
  }

  /**
   * Actualizar estado de una incidencia con validación de roles y destinatario
   */
  async cambiarEstado(
    id: number,
    nuevoEstadoRaw: string,
    user: AuthenticatedUser
  ): Promise<IncidenciaItem> {
    const estado = typeof nuevoEstadoRaw === 'string' ? nuevoEstadoRaw : '';
    if (!estadosIncidencia.some((value) => value === estado)) {
      const err = new Error(`Estado no permitido: ${nuevoEstadoRaw}`);
      (err as any).status = 400;
      throw err;
    }

    const checkRes = await pool.query('SELECT * FROM public.incidencias WHERE id_incidencia = $1;', [id]);
    if (checkRes.rows.length === 0) {
      const err = new Error('Incidencia no encontrada.');
      (err as any).status = 404;
      throw err;
    }

    const inc = checkRes.rows[0];
    const esAdmin = user?.rol === 'ADMIN' || user?.roles?.includes('ADMIN');
    const esTerapeuta = user?.rol === 'TERAPEUTA' || user?.roles?.includes('TERAPEUTA');

    if (esAdmin) {
      // ADMIN puede gestionar el estado de cualquier incidencia
    } else if (esTerapeuta) {
      const terRes = await pool.query('SELECT id_terapeuta FROM public.terapeutas WHERE id_usuario = $1;', [user.id_usuario]);
      const myTerapeutaId = terRes.rows.length > 0 ? terRes.rows[0].id_terapeuta : null;
      if (inc.area_destino !== 'TERAPEUTA' || myTerapeutaId === null || inc.id_terapeuta !== myTerapeutaId) {
        const err = new Error('Un terapeuta no puede modificar incidencias que no le pertenecen.');
        (err as any).status = 403;
        throw err;
      }
    } else {
      const err = new Error('No tiene permisos para modificar el estado de esta incidencia.');
      (err as any).status = 403;
      throw err;
    }

    assertReaperturaPermitida(inc, estado);

    const updateRes = await pool.query(
      `UPDATE public.incidencias 
       SET estado = $1, fecha_actualizacion = NOW() 
       WHERE id_incidencia = $2 
       RETURNING *;`,
      [estado, id]
    );

    const r = updateRes.rows[0];
    return {
      id_incidencia: r.id_incidencia,
      ticket: r.ticket,
      tipo: r.tipo,
      titulo: r.titulo || r.tipo,
      descripcion: r.solicitud,
      solicitante: r.solicitante,
      rol_solicitante: r.rol_solicitante,
      area_destino: r.area_destino,
      responsable: r.responsable,
      id_terapeuta: r.id_terapeuta,
      prioridad: r.prioridad,
      prioridad_texto: this.prioridadTexto(r.prioridad),
      estado: normalizarEstadoPersistido(r.estado),
      es_prueba: r.es_prueba,
      fecha_creacion: new Date(r.fecha_creacion).toISOString(),
      fecha_actualizacion: new Date(r.fecha_actualizacion || r.fecha_creacion).toISOString(),
    };
  }

  /**
   * Terapeutas con los que el núcleo familiar del padre ha tenido sesiones previas + todos los disponibles para 'Otro'
   */
  async obtenerTerapeutasRelacionados(userId: number): Promise<{
    previos: Array<{ id_terapeuta: number; nombre: string; especialidad: string }>;
    disponibles: Array<{ id_terapeuta: number; nombre: string; especialidad: string }>;
  }> {
    try {
      // 1. Terapeutas previos consultando reservas de pacientes del tutor
      const previosRes = await pool.query(
        `SELECT DISTINCT t.id_terapeuta, 
                CONCAT(u.nombres, ' ', u.apellidos) as nombre,
                t.especialidad
         FROM public.reservas r
         JOIN public.pacientes p ON r.id_paciente = p.id_paciente
         JOIN public.tutores tut ON p.id_tutor = tut.id_tutor
         JOIN public.terapeutas t ON r.id_terapeuta = t.id_terapeuta
         JOIN public.usuarios u ON t.id_usuario = u.id_usuario
         WHERE tut.id_usuario = $1
           AND u.activo = true
         ORDER BY nombre;`,
        [userId]
      );

      // 2. Todos los terapeutas disponibles para la opción 'Otro'
      const todosRes = await pool.query(
        `SELECT t.id_terapeuta, 
                CONCAT(u.nombres, ' ', u.apellidos) as nombre,
                t.especialidad
         FROM public.terapeutas t
         JOIN public.usuarios u ON t.id_usuario = u.id_usuario
         WHERE u.activo = true
         ORDER BY nombre;`
      );

      return {
        previos: previosRes.rows.map((r) => ({
          id_terapeuta: r.id_terapeuta,
          nombre: r.nombre.trim(),
          especialidad: r.especialidad || 'Especialista en Lenguaje',
        })),
        disponibles: todosRes.rows.map((r) => ({
          id_terapeuta: r.id_terapeuta,
          nombre: r.nombre.trim(),
          especialidad: r.especialidad || 'Especialista en Lenguaje',
        })),
      };
    } catch (err) {
      throw err;
    }
  }

  /**
   * Redirigir una incidencia a otra área de destino (ADMINISTRACION, SOPORTE_TECNICO o TERAPEUTA)
   */
  async redirigir(
    id: number,
    nuevaArea: 'ADMINISTRACION' | 'SOPORTE_TECNICO' | 'TERAPEUTA',
    idTerapeuta: number | null | undefined,
    user: AuthenticatedUser
  ): Promise<IncidenciaAdminItem> {
    if (user.rol !== 'ADMIN' && !user.roles?.includes('ADMIN')) {
      const err = new Error('Solo administración puede redirigir incidencias.');
      (err as any).status = 403;
      throw err;
    }

    const checkRes = await pool.query('SELECT * FROM public.incidencias WHERE id_incidencia = $1;', [id]);
    if (checkRes.rows.length === 0) {
      const err = new Error('Incidencia no encontrada.');
      (err as any).status = 404;
      throw err;
    }

    const responsable =
      nuevaArea === 'SOPORTE_TECNICO' ? 'soporte_tecnico' : nuevaArea === 'TERAPEUTA' ? 'terapeuta' : 'admin';
    let terId: number | null = null;
    if (nuevaArea === 'TERAPEUTA') {
      if (typeof idTerapeuta !== 'number' || !Number.isSafeInteger(idTerapeuta) || idTerapeuta <= 0) {
        const err = new Error('Debe seleccionar un terapeuta válido (id_terapeuta entero positivo).');
        (err as any).status = 400;
        throw err;
      }
      const terCheck = await pool.query(
        `SELECT t.id_terapeuta
         FROM public.terapeutas t
         JOIN public.usuarios u ON t.id_usuario = u.id_usuario
         WHERE t.id_terapeuta = $1 AND u.activo = true;`,
        [idTerapeuta]
      );
      if (terCheck.rows.length === 0) {
        const err = new Error('Terapeuta no encontrado o inactivo.');
        (err as any).status = 404;
        throw err;
      }
      terId = idTerapeuta;
    }

    const updateRes = await pool.query(
      `UPDATE public.incidencias
       SET area_destino = $1, responsable = $2, id_terapeuta = $3, fecha_actualizacion = NOW()
       WHERE id_incidencia = $4
       RETURNING *;`,
      [nuevaArea, responsable, terId, id]
    );

    const r = updateRes.rows[0];
    let terapeuta_nombre = null;
    if (r.id_terapeuta) {
      const terRes = await pool.query(
        `SELECT CONCAT(u.nombres, ' ', u.apellidos) as nombre
         FROM terapeutas t
         JOIN usuarios u ON t.id_usuario = u.id_usuario
         WHERE t.id_terapeuta = $1;`,
        [r.id_terapeuta]
      );
      if (terRes.rows.length > 0) terapeuta_nombre = terRes.rows[0].nombre.trim();
    }

    return {
      id_incidencia: r.id_incidencia,
      ticket: r.ticket,
      tipo: r.tipo,
      titulo: r.titulo || r.tipo,
      descripcion: r.solicitud,
      solicitante: r.solicitante,
      rol_solicitante: r.rol_solicitante,
      area_destino: r.area_destino,
      responsable: r.responsable,
      id_terapeuta: r.id_terapeuta,
      terapeuta_nombre,
      prioridad: r.prioridad,
      prioridad_texto: this.prioridadTexto(r.prioridad),
      estado: normalizarEstadoPersistido(r.estado),
      envio_id: r.envio_id,
      es_prueba: r.es_prueba,
      fecha_creacion: new Date(r.fecha_creacion).toISOString(),
      fecha_actualizacion: new Date(r.fecha_actualizacion || r.fecha_creacion).toISOString(),
      usuario: (r.solicitante || 'Usuario').trim(),
      rol: r.rol_solicitante || 'PADRE',
    };
  }

  /**
   * Revocar estado de una incidencia resuelta devolviéndola a 'EN ATENCIÓN', sujeto al límite de 2 días
   */
  async revocar(id: number, user: AuthenticatedUser): Promise<IncidenciaItem> {
    return this.cambiarEstado(id, 'EN ATENCIÓN', user);
  }
}

export const incidenciasService = new IncidenciasService();
