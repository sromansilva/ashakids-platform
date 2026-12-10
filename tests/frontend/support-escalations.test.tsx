import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SoporteIncidencias } from '@/modules/soporte/presentation/SoporteIncidencias';
import { soporteService } from '@/modules/soporte/infrastructure/soporteService';

vi.mock('@/modules/soporte/infrastructure/soporteService', () => ({
  soporteService: {
    listar: vi.fn(),
    obtener: vi.fn(),
    crear: vi.fn(),
    estado: vi.fn(),
    notas: vi.fn(),
    responder: vi.fn(),
    listarEscalamientos: vi.fn(),
    obtenerEscalamiento: vi.fn(),
    notasEscalamiento: vi.fn(),
    responderEscalamiento: vi.fn(),
  },
}));

const techTicket = {
  id_incidencia: 7,
  ticket: 'INC-00007',
  tipo: 'Funcional',
  descripcion: 'No carga la pantalla.',
  rol_solicitante: 'PADRE',
  prioridad: 2,
  estado: 'RECIBIDA',
  fecha_creacion: '2026-11-05T12:00:00Z',
  fecha_actualizacion: '2026-11-05T12:00:00Z',
};

const escalationTicket = {
  id_incidencia: 12,
  ticket: 'INC-00012',
  tipo: 'Cuentas y Permisos',
  titulo: 'Permiso de lectura',
  descripcion: 'Necesito acceso al módulo de reportes.',
  rol_solicitante: 'SOPORTE_TECNICO',
  prioridad: 2,
  estado: 'EN ATENCIÓN',
  fecha_creacion: '2026-11-06T15:30:00Z',
  fecha_actualizacion: '2026-11-06T15:30:00Z',
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(soporteService.listar).mockResolvedValue({ items: [techTicket], total: 1 });
  vi.mocked(soporteService.listarEscalamientos).mockResolvedValue({ items: [escalationTicket], total: 1 });
  vi.mocked(soporteService.obtenerEscalamiento).mockResolvedValue(escalationTicket);
  vi.mocked(soporteService.notasEscalamiento).mockResolvedValue({
    items: [
      {
        id_nota: 1,
        contenido: 'Estamos revisando tu solicitud.',
        interna: false,
        fecha_creacion: '2026-11-06T16:00:00Z',
        autor: 'Administración',
      },
      {
        id_nota: 2,
        contenido: 'Nota interna oculta',
        interna: true,
        fecha_creacion: '2026-11-06T16:05:00Z',
        autor: 'Administración',
      },
    ],
  });
  vi.mocked(soporteService.responderEscalamiento).mockResolvedValue({
    id_nota: 3,
    contenido: 'Gracias, quedo atento.',
    interna: false,
    fecha_creacion: '2026-11-06T16:10:00Z',
    autor: 'Soporte Técnico',
  });
});

it('preserves technical inbox and shows escalations tab with detail and public reply', async () => {
  render(
    <MemoryRouter initialEntries={['/soporte']}>
      <Routes>
        <Route path="/soporte" element={<SoporteIncidencias />} />
      </Routes>
    </MemoryRouter>
  );

  expect(await screen.findByText('INC-00007')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: 'Solicitudes a Administración' }));
  expect(await screen.findByText('INC-00012')).toBeInTheDocument();
  expect(screen.queryByText(/Mostrando/i)).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Anterior' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Siguiente' })).not.toBeInTheDocument();
  expect(screen.getAllByText('En atención').length).toBeGreaterThan(0);

  fireEvent.click(screen.getByRole('button', { name: /INC-00012/i }));
  expect(await screen.findByText('Estamos revisando tu solicitud.')).toBeInTheDocument();
  expect(screen.queryByText('Nota interna oculta')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Estado')).not.toBeInTheDocument();
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

  fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Gracias, quedo atento.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));

  expect(await screen.findByText('Gracias, quedo atento.')).toBeInTheDocument();
  expect(soporteService.responderEscalamiento).toHaveBeenCalledWith(12, 'Gracias, quedo atento.');
});

it('associates each support tab with its panel and supports arrow, Home and End keys', async () => {
  render(
    <MemoryRouter initialEntries={['/soporte']}>
      <Routes>
        <Route path="/soporte" element={<SoporteIncidencias />} />
      </Routes>
    </MemoryRouter>
  );

  const technicalTab = screen.getByRole('tab', { name: 'Bandeja técnica' });
  const escalationsTab = screen.getByRole('tab', { name: 'Solicitudes a Administración' });
  const panelControlledBy = (tab: HTMLElement) => {
    const panelId = tab.getAttribute('aria-controls');
    expect(panelId).toBeTruthy();
    const panel = panelId ? document.getElementById(panelId) : null;
    expect(panel).not.toBeNull();
    return panel as HTMLElement;
  };
  const technicalPanel = panelControlledBy(technicalTab);
  const escalationsPanel = panelControlledBy(escalationsTab);

  expect(technicalTab).toHaveAttribute('aria-controls', technicalPanel.id);
  expect(escalationsTab).toHaveAttribute('aria-controls', escalationsPanel.id);
  expect(technicalPanel).toHaveAttribute('role', 'tabpanel');
  expect(technicalPanel).toHaveAttribute('aria-labelledby', technicalTab.id);
  expect(escalationsPanel).toHaveAttribute('role', 'tabpanel');
  expect(escalationsPanel).toHaveAttribute('aria-labelledby', escalationsTab.id);
  expect(technicalPanel).not.toHaveAttribute('hidden');
  expect(escalationsPanel).toHaveAttribute('hidden');
  expect(technicalTab).toHaveAttribute('tabindex', '0');
  expect(escalationsTab).toHaveAttribute('tabindex', '-1');

  fireEvent.keyDown(technicalTab, { key: 'End' });
  expect(escalationsTab).toHaveFocus();
  expect(escalationsTab).toHaveAttribute('aria-selected', 'true');
  expect(escalationsPanel).not.toHaveAttribute('hidden');
  expect(technicalPanel).toHaveAttribute('hidden');

  fireEvent.keyDown(escalationsTab, { key: 'ArrowLeft' });
  expect(technicalTab).toHaveFocus();
  expect(technicalTab).toHaveAttribute('aria-selected', 'true');

  fireEvent.keyDown(technicalTab, { key: 'ArrowRight' });
  expect(escalationsTab).toHaveFocus();
  expect(escalationsTab).toHaveAttribute('aria-selected', 'true');

  fireEvent.keyDown(escalationsTab, { key: 'Home' });
  expect(technicalTab).toHaveFocus();
});

it('handles empty, error/retry, and pagination states in escalations tab', async () => {
  vi.mocked(soporteService.listarEscalamientos)
    .mockRejectedValueOnce(new Error('Fallo de red'))
    .mockResolvedValueOnce({ items: [], total: 0 });

  render(
    <MemoryRouter initialEntries={['/soporte']}>
      <Routes>
        <Route path="/soporte" element={<SoporteIncidencias />} />
      </Routes>
    </MemoryRouter>
  );

  await screen.findByText('INC-00007');
  fireEvent.click(screen.getByRole('tab', { name: 'Solicitudes a Administración' }));

  expect(await screen.findByText('Fallo de red')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

  expect(await screen.findByText('Aún no hay solicitudes enviadas')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Anterior' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Siguiente' })).not.toBeInTheDocument();
});

it('refreshes escalations after sending a new access request', async () => {
  vi.mocked(soporteService.crear).mockResolvedValue({
    ...escalationTicket,
    id_incidencia: 15,
    ticket: 'INC-00015',
    estado: 'RECIBIDA',
    area_destino: 'ADMINISTRACION',
  });
  vi.mocked(soporteService.listarEscalamientos).mockResolvedValue({
    items: [{ ...escalationTicket, id_incidencia: 15, ticket: 'INC-00015', estado: 'RECIBIDA' }],
    total: 1,
  });

  render(
    <MemoryRouter initialEntries={['/soporte']}>
      <Routes>
        <Route path="/soporte" element={<SoporteIncidencias />} />
      </Routes>
    </MemoryRouter>
  );

  await screen.findByText('INC-00007');
  fireEvent.click(screen.getByRole('button', { name: 'Solicitar permisos a Administración' }));
  fireEvent.change(screen.getByLabelText('¿Qué tipo de problema es?'), { target: { value: 'Problemas de permisos' } });
  fireEvent.change(screen.getByLabelText('¿Qué pasa exactamente?'), { target: { value: 'Cuentas y Permisos' } });
  fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Acceso a reportes' } });
  fireEvent.change(screen.getByLabelText('Descripción breve'), { target: { value: 'Acceso a reportes.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar a Administración' }));

  expect(await screen.findByText('Ticket INC-00015 registrado')).toBeInTheDocument();
  expect(screen.getByText(/puedes seguir su estado y responder en la pestaña/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: 'Solicitudes a Administración' }));
  await waitFor(() => expect(screen.getByText('INC-00015')).toBeInTheDocument());
});

it('shows escalation pagination controls and range when total exceeds 30', async () => {
  vi.mocked(soporteService.listarEscalamientos).mockResolvedValueOnce({
    items: [
      {
        id_incidencia: 20,
        ticket: 'INC-00020',
        tipo: 'Cuentas y Permisos',
        titulo: 'Solicitud paginada',
        descripcion: 'Solicitud paginada de prueba.',
        rol_solicitante: 'SOPORTE_TECNICO',
        prioridad: 2,
        estado: 'EN ATENCIÓN',
        fecha_creacion: '2026-11-06T16:00:00Z',
        fecha_actualizacion: '2026-11-06T16:00:00Z',
      },
    ],
    total: 31,
  });

  render(
    <MemoryRouter initialEntries={['/soporte']}>
      <Routes>
        <Route path="/soporte" element={<SoporteIncidencias />} />
      </Routes>
    </MemoryRouter>
  );

  await screen.findByText('INC-00007');
  fireEvent.click(screen.getByRole('tab', { name: 'Solicitudes a Administración' }));

  expect(await screen.findByText('INC-00020')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Anterior' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Siguiente' })).toBeInTheDocument();
  expect(screen.getByText('Mostrando 1–30 de 31')).toBeInTheDocument();
});
