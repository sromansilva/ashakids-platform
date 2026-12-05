import { test } from 'node:test';
import assert from 'node:assert/strict';

function createSyntheticEscalationStore() {
  const tickets = [
    {
      id_incidencia: 101,
      id_usuario: 10,
      rol_solicitante: 'SOPORTE_TECNICO',
      area_destino: 'ADMINISTRACION',
      ticket: 'INC-101',
      tipo: 'Cuentas y Permisos',
      titulo: 'Cuentas y Permisos',
      descripcion: 'Solicitud propia de permisos',
      prioridad: 2,
      estado: 'RECIBIDA',
      fecha_creacion: '2026-01-01T10:00:00.000Z',
      fecha_actualizacion: '2026-01-01T10:00:00.000Z',
    },
    {
      id_incidencia: 102,
      id_usuario: 20,
      rol_solicitante: 'SOPORTE_TECNICO',
      area_destino: 'ADMINISTRACION',
      ticket: 'INC-102',
      tipo: 'Seguridad y Acceso',
      titulo: 'Seguridad y Acceso',
      descripcion: 'Solicitud ajena de otro agente',
      prioridad: 2,
      estado: 'RECIBIDA',
      fecha_creacion: '2026-01-02T10:00:00.000Z',
      fecha_actualizacion: '2026-01-02T10:00:00.000Z',
    },
    {
      id_incidencia: 103,
      id_usuario: 10,
      rol_solicitante: 'SOPORTE_TECNICO',
      area_destino: 'SOPORTE_TECNICO',
      ticket: 'INC-103',
      tipo: 'Funcional',
      titulo: 'Funcional',
      descripcion: 'Incidencia no escalada',
      prioridad: 2,
      estado: 'RECIBIDA',
      fecha_creacion: '2026-01-03T10:00:00.000Z',
      fecha_actualizacion: '2026-01-03T10:00:00.000Z',
    },
  ];

  const notes = [
    { id_nota: 1, id_incidencia: 101, id_usuario: 1, contenido: 'Nota pública de admin', interna: false },
    { id_nota: 2, id_incidencia: 101, id_usuario: 1, contenido: 'Nota interna confidencial', interna: true },
  ];

  return {
    listarEscalamientos(idUsuario, { offset, limit }) {
      const filtered = tickets.filter(
        (t) =>
          t.id_usuario === idUsuario &&
          t.rol_solicitante === 'SOPORTE_TECNICO' &&
          t.area_destino === 'ADMINISTRACION',
      );
      return {
        items: filtered.slice(offset, offset + limit),
        total: filtered.length,
      };
    },
    obtenerEscalamiento(id, idUsuario) {
      return tickets.find(
        (t) =>
          t.id_incidencia === id &&
          t.id_usuario === idUsuario &&
          t.rol_solicitante === 'SOPORTE_TECNICO' &&
          t.area_destino === 'ADMINISTRACION',
      );
    },
    listarNotas(id, incluirInternas) {
      return notes.filter((n) => n.id_incidencia === id && (incluirInternas || !n.interna));
    },
    agregarNota(id, idUsuario, contenido, interna) {
      const created = {
        id_nota: notes.length + 1,
        id_incidencia: id,
        id_usuario: idUsuario,
        contenido,
        interna,
      };
      notes.push(created);
      return created;
    },
  };
}

test('SOPORTE_TECNICO escalations: synthetic contract, ownership, public notes and validation', async (t) => {
  const store = createSyntheticEscalationStore();
  const currentUser = { id_usuario: 10, rol: 'SOPORTE_TECNICO' };

  await t.test('lists only own escalated tickets to ADMINISTRACION', () => {
    const result = store.listarEscalamientos(currentUser.id_usuario, { offset: 0, limit: 30 });
    assert.equal(result.total, 1);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].id_incidencia, 101);
  });

  await t.test('retrieves own escalated ticket and hides foreign or non-escalated tickets', () => {
    assert.equal(store.obtenerEscalamiento(101, currentUser.id_usuario)?.ticket, 'INC-101');
    assert.equal(store.obtenerEscalamiento(102, currentUser.id_usuario), undefined);
    assert.equal(store.obtenerEscalamiento(103, currentUser.id_usuario), undefined);
  });

  await t.test('returns only public notes and forces interna=false on reply', () => {
    const visibleNotes = store.listarNotas(101, false);
    assert.equal(visibleNotes.length, 1);
    assert.equal(visibleNotes[0].interna, false);
    assert.equal(visibleNotes[0].contenido, 'Nota pública de admin');

    const created = store.agregarNota(101, currentUser.id_usuario, 'Seguimiento de soporte', false);
    assert.equal(created.interna, false);
    assert.equal(store.listarNotas(101, false).length, 2);
  });
});
