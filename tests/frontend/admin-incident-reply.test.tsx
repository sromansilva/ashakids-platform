import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { AdminIncidentDetailModal } from '@/modules/admin/presentation/AdminIncidentDetailModal';
import {
  incidenciasService,
  type IncidenciaAdmin,
} from '@/modules/comunicacion/infrastructure/incidenciasService';

vi.mock('@/modules/comunicacion/infrastructure/incidenciasService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/modules/comunicacion/infrastructure/incidenciasService')>();
  return {
    ...actual,
    incidenciasService: {
      ...actual.incidenciasService,
      notas: vi.fn(),
      responderNota: vi.fn(),
      terapeutasRelacionados: vi.fn(),
    },
  };
});

function buildIncident(overrides: Partial<IncidenciaAdmin> = {}): IncidenciaAdmin {
  return {
    id_incidencia: 42,
    codigo: 'INC-42',
    tipo: 'Cuentas y Permisos',
    titulo: 'Permiso de acceso pendiente',
    descripcion: 'Se requiere habilitar acceso administrativo.',
    usuario: 'Soporte Asha',
    rol: 'SOPORTE_TECNICO',
    area_destino: 'ADMINISTRACION',
    estado: 'EN ATENCIÓN',
    fecha_creacion: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

const noopAsync = async () => {};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(incidenciasService.notas).mockResolvedValue({ items: [] });
  vi.mocked(incidenciasService.terapeutasRelacionados).mockResolvedValue({
    previos: [],
    disponibles: [],
  });
});

it('muestra el compositor de respuesta pública sin toggle de nota interna para SOPORTE_TECNICO -> ADMINISTRACION', async () => {
  render(
    <AdminIncidentDetailModal
      item={buildIncident()}
      onClose={() => {}}
      onUpdateEstado={noopAsync}
      onRedirigir={noopAsync}
      onRevocar={noopAsync}
      saving={null}
      actionError=""
    />
  );

  expect(await screen.findByLabelText('Responder a soporte técnico')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Enviar respuesta' })).toBeTruthy();
  expect(screen.queryByLabelText(/Nota interna/i)).toBeNull();
});

it('mantiene solo lectura para incidencias de otros roles o áreas', async () => {
  const { rerender } = render(
    <AdminIncidentDetailModal
      item={buildIncident({ rol: 'PADRE', area_destino: 'ADMINISTRACION' })}
      onClose={() => {}}
      onUpdateEstado={noopAsync}
      onRedirigir={noopAsync}
      onRevocar={noopAsync}
      saving={null}
      actionError=""
    />
  );

  await screen.findByText('Todavía no hay respuestas.');
  expect(screen.queryByLabelText('Responder a soporte técnico')).toBeNull();

  rerender(
    <AdminIncidentDetailModal
      item={buildIncident({ rol: 'SOPORTE_TECNICO', area_destino: 'SOPORTE_TECNICO' })}
      onClose={() => {}}
      onUpdateEstado={noopAsync}
      onRedirigir={noopAsync}
      onRevocar={noopAsync}
      saving={null}
      actionError=""
    />
  );

  expect(screen.queryByLabelText('Responder a soporte técnico')).toBeNull();
});

it('envía la respuesta pública, la muestra en el hilo y anuncia el estado', async () => {
  vi.mocked(incidenciasService.notas)
    .mockResolvedValueOnce({ items: [] })
    .mockResolvedValueOnce({
      items: [
        {
          id_nota: 101,
          id_incidencia: 42,
          autor: 'Administración',
          rol_autor: 'ADMIN',
          contenido: 'Permiso habilitado correctamente.',
          interna: false,
          fecha_creacion: '2026-12-05T08:00:00.000Z',
        },
      ],
    });
  vi.mocked(incidenciasService.responderNota).mockResolvedValue({
    id_nota: 101,
    id_incidencia: 42,
    autor: 'Administración',
    rol_autor: 'ADMIN',
    contenido: 'Permiso habilitado correctamente.',
    interna: false,
    fecha_creacion: '2026-12-05T08:00:00.000Z',
  });

  render(
    <AdminIncidentDetailModal
      item={buildIncident()}
      onClose={() => {}}
      onUpdateEstado={noopAsync}
      onRedirigir={noopAsync}
      onRevocar={noopAsync}
      saving={null}
      actionError=""
    />
  );

  const textarea = await screen.findByLabelText('Responder a soporte técnico');
  fireEvent.change(textarea, { target: { value: 'Permiso habilitado correctamente.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));

  await waitFor(() => {
    expect(incidenciasService.responderNota).toHaveBeenCalledWith(42, 'Permiso habilitado correctamente.');
  });

  expect(await screen.findByRole('status')).toHaveTextContent('Respuesta pública enviada.');
  expect(await screen.findByText('Permiso habilitado correctamente.')).toBeTruthy();
});

it('anuncia el error si falla el envío de la respuesta pública', async () => {
  vi.mocked(incidenciasService.responderNota).mockRejectedValueOnce(new Error('Error de red al enviar'));

  render(
    <AdminIncidentDetailModal
      item={buildIncident()}
      onClose={() => {}}
      onUpdateEstado={noopAsync}
      onRedirigir={noopAsync}
      onRevocar={noopAsync}
      saving={null}
      actionError=""
    />
  );

  const textarea = await screen.findByLabelText('Responder a soporte técnico');
  fireEvent.change(textarea, { target: { value: 'Intento de respuesta' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Error de red al enviar');
});

it('focuses the incident dialog, traps Tab and restores focus to its opener on Escape', async () => {
  const onClose = vi.fn();
  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>Abrir incidencia</button>
        {open && (
          <AdminIncidentDetailModal
            item={buildIncident()}
            onClose={() => {
              onClose();
              setOpen(false);
            }}
            onUpdateEstado={noopAsync}
            onRedirigir={noopAsync}
            onRevocar={noopAsync}
            saving={null}
            actionError=""
          />
        )}
      </>
    );
  }

  render(<Harness />);
  const opener = screen.getByRole('button', { name: 'Abrir incidencia' });
  opener.focus();
  fireEvent.click(opener);

  const dialog = await screen.findByRole('dialog', { name: 'Permiso de acceso pendiente' });
  const closeButton = dialog.querySelector<HTMLButtonElement>('button[aria-label="Cerrar"]');
  expect(closeButton).not.toBeNull();
  await waitFor(() => expect(closeButton!).toHaveFocus());
  const buttons = [...dialog.querySelectorAll<HTMLButtonElement>('button:not([disabled])')];
  expect(buttons.length).toBeGreaterThan(1);
  expect(buttons[0]).toBe(closeButton);

  fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
  expect(buttons[buttons.length - 1]).toHaveFocus();
  fireEvent.keyDown(buttons[buttons.length - 1], { key: 'Tab' });
  expect(buttons[0]).toHaveFocus();

  fireEvent.keyDown(dialog, { key: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(opener).toHaveFocus();
});
