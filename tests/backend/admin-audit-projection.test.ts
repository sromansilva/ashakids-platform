import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
const { projectSafeAuditChanges } = await import('../../backend/dist/modules/admin/audit-details.js');

describe('projectSafeAuditChanges', () => {
  it('proyecta cambios permitidos de rol, booleano y estado en usuarios', () => {
    const result = projectSafeAuditChanges(
      'usuarios',
      {
        rol: 'PADRE',
        activo: true,
        estado_cuenta: 'PENDIENTE',
        estado_envio: 'PENDIENTE',
      },
      {
        rol: 'TERAPEUTA',
        activo: false,
        estado_cuenta: 'ACTIVA',
        estado_envio: 'ENVIADO',
      }
    );

    assert.deepEqual(result, [
      { campo: 'rol', etiqueta: 'Rol', anterior: 'PADRE', nuevo: 'TERAPEUTA' },
      { campo: 'activo', etiqueta: 'Estado activo', anterior: true, nuevo: false },
      { campo: 'estado_cuenta', etiqueta: 'Estado de cuenta', anterior: 'PENDIENTE', nuevo: 'ACTIVA' },
      { campo: 'estado_envio', etiqueta: 'Estado de envío', anterior: 'PENDIENTE', nuevo: 'ENVIADO' },
    ]);
  });

  it('proyecta cambios de estado en solicitudes_acceso_familia e incidencias', () => {
    assert.deepEqual(
      projectSafeAuditChanges(
        'solicitudes_acceso_familia',
        { estado: 'PENDIENTE' },
        { estado: 'APROBADA' }
      ),
      [{ campo: 'estado', etiqueta: 'Estado de solicitud', anterior: 'PENDIENTE', nuevo: 'APROBADA' }]
    );

    assert.deepEqual(
      projectSafeAuditChanges(
        'incidencias',
        { estado: 'ABIERTA' },
        { estado: 'RESUELTA' }
      ),
      [{ campo: 'estado', etiqueta: 'Estado de incidencia', anterior: 'ABIERTA', nuevo: 'RESUELTA' }]
    );
  });

  it('redacta y excluye PII, texto libre, datos clínicos y objetos anidados', () => {
    const result = projectSafeAuditChanges(
      'usuarios',
      {
        nombres: 'Ana',
        apellidos: 'Pérez',
        email: 'ana@example.com',
        telefono: '999888777',
        direccion: 'Av. Lima 123',
        dni: '12345678',
        codigo_usuario: 'USR-001',
        motivo: 'Texto libre confidencial',
        consentimiento: true,
        transcripcion: 'Texto de sesión',
        diagnostico: 'F80.1',
        evaluacion: { puntaje: 5 },
        narrativa: 'Narrativa clínica',
        nested: { rol: 'ADMIN', estado: 'ACTIVA' },
        activo: true,
      },
      {
        nombres: 'Ana Maria',
        email: 'otro@example.com',
        dni: '87654321',
        motivo: 'Otro motivo',
        diagnostico: 'F80.2',
        nested: { rol: 'PADRE', estado: 'INACTIVA' },
        activo: false,
      }
    );

    assert.deepEqual(result, [
      { campo: 'activo', etiqueta: 'Estado activo', anterior: true, nuevo: false },
    ]);
  });

  it('rechaza roles inválidos, booleanos no estrictos y estados fuera de formato enum', () => {
    const result = projectSafeAuditChanges(
      'usuarios',
      {
        rol: 'SUPER_ADMIN_INVENTADO',
        activo: 'true',
        estado_cuenta: 'texto libre con espacios',
        estado_envio: 'a'.repeat(40),
      },
      {
        rol: 'HACKER',
        activo: 1,
        estado_cuenta: 'lowercase_invalid',
        estado_envio: { nested: 'ENVIADO' },
      }
    );

    assert.deepEqual(result, []);
  });

  it('devuelve arreglo vacío para tablas fuera de la allowlist o sin diferencias', () => {
    assert.deepEqual(
      projectSafeAuditChanges('evaluaciones_clinicas', { estado: 'BORRADOR' }, { estado: 'CONFIRMADA' }),
      []
    );
    assert.deepEqual(
      projectSafeAuditChanges('usuarios', { activo: true }, { activo: true }),
      []
    );
    assert.deepEqual(
      projectSafeAuditChanges('usuarios', null, null),
      []
    );
  });

  it('proyecta campos de identidad permitidos y activo desde campos_modificados sin exponer valores', () => {
    const result = projectSafeAuditChanges(
      'usuarios',
      {
        nombres: 'Ana',
        apellidos: 'Pérez',
        email: 'ana@example.com',
        telefono: '999888777',
        direccion: 'Av. Lima 123',
      },
      {
        nombres: 'Ana Maria',
        apellidos: 'Gómez',
        email: 'ana.maria@example.com',
        telefono: '988777666',
        direccion: 'Jr. Cusco 456',
        campos_modificados: ['nombres', 'apellidos', 'email', 'activo', 'telefono', 'direccion'],
      }
    );

    assert.deepEqual(result, [
      { campo: 'nombres', etiqueta: 'Nombres', anterior: null, nuevo: null, solo_campo_modificado: true },
      { campo: 'apellidos', etiqueta: 'Apellidos', anterior: null, nuevo: null, solo_campo_modificado: true },
      { campo: 'email', etiqueta: 'Correo electrónico', anterior: null, nuevo: null, solo_campo_modificado: true },
      { campo: 'activo', etiqueta: 'Estado activo', anterior: null, nuevo: null, solo_campo_modificado: true },
    ]);
  });

  it('no duplica un campo si ya fue proyectado desde los snapshots normales', () => {
    const result = projectSafeAuditChanges(
      'usuarios',
      { activo: true },
      {
        activo: false,
        campos_modificados: ['activo', 'nombres'],
      }
    );

    assert.deepEqual(result, [
      { campo: 'activo', etiqueta: 'Estado activo', anterior: true, nuevo: false },
      { campo: 'nombres', etiqueta: 'Nombres', anterior: null, nuevo: null, solo_campo_modificado: true },
    ]);
  });

  it('deduplica campos_modificados e ignora campos desconocidos, maliciosos o no string', () => {
    const result = projectSafeAuditChanges(
      'usuarios',
      null,
      {
        campos_modificados: [
          'nombres',
          'dni',
          'password',
          '__proto__',
          'constructor',
          ' nombres ',
          'EMAIL',
          123,
          null,
          { campo: 'email' },
          'nombres',
          'email',
        ],
      }
    );

    assert.deepEqual(result, [
      { campo: 'nombres', etiqueta: 'Nombres', anterior: null, nuevo: null, solo_campo_modificado: true },
      { campo: 'email', etiqueta: 'Correo electrónico', anterior: null, nuevo: null, solo_campo_modificado: true },
    ]);
  });

  it('proyecta campos fijos de tutores y terapeutas desde campos_modificados sin exponer valores', () => {
    const tutorResult = projectSafeAuditChanges(
      'tutores',
      { parentesco: 'Madre', telefono: '999888777', direccion: 'Av. Lima 123' },
      {
        parentesco: 'Padre',
        telefono: '911222333',
        direccion: 'Jr. Cusco 456',
        campos_modificados: ['parentesco', 'telefono', 'direccion', 'dni', '__proto__'],
      }
    );

    assert.deepEqual(tutorResult, [
      { campo: 'parentesco', etiqueta: 'Parentesco', anterior: null, nuevo: null, solo_campo_modificado: true },
      { campo: 'telefono', etiqueta: 'Teléfono', anterior: null, nuevo: null, solo_campo_modificado: true },
      { campo: 'direccion', etiqueta: 'Dirección', anterior: null, nuevo: null, solo_campo_modificado: true },
    ]);

    const terapeutaResult = projectSafeAuditChanges(
      'terapeutas',
      { especialidad: 'Lenguaje', anios_experiencia: 3, idiomas: 'Español' },
      {
        especialidad: 'Habla y Fluidez',
        anios_experiencia: 5,
        idiomas: 'Español, Inglés',
        campos_modificados: ['especialidad', 'anios_experiencia', 'idiomas', 'colegiatura'],
      }
    );

    assert.deepEqual(terapeutaResult, [
      { campo: 'especialidad', etiqueta: 'Especialidad', anterior: null, nuevo: null, solo_campo_modificado: true },
      { campo: 'anios_experiencia', etiqueta: 'Años de experiencia', anterior: null, nuevo: null, solo_campo_modificado: true },
      { campo: 'idiomas', etiqueta: 'Idiomas', anterior: null, nuevo: null, solo_campo_modificado: true },
    ]);
  });
});
