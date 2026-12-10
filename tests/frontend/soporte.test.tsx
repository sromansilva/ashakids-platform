import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SoporteIncidencias } from '@/modules/soporte/presentation/SoporteIncidencias';
import { SoporteDetalle } from '@/modules/soporte/presentation/SoporteDetalle';
import { soporteService } from '@/modules/soporte/infrastructure/soporteService';

vi.mock('@/modules/soporte/infrastructure/soporteService', () => ({ soporteService: {
  listar: vi.fn(), obtener: vi.fn(), crear: vi.fn(), estado: vi.fn(), notas: vi.fn(), responder: vi.fn(),
} }));
const ticket = { id_incidencia: 7, ticket: 'INC-00007', tipo: 'Funcional', descripcion: 'No carga la pantalla.', rol_solicitante: 'PADRE', prioridad: 2, estado: 'RECIBIDA', fecha_creacion: '2026-11-05T12:00:00Z', fecha_actualizacion: '2026-11-05T12:00:00Z' };
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(soporteService.listar).mockResolvedValue({ items: [ticket], total: 1 });
  vi.mocked(soporteService.obtener).mockResolvedValue(ticket);
  vi.mocked(soporteService.notas).mockResolvedValue({ items: [] });
});

it('lists technical incidents and sends support access requests to Administration', async () => {
  vi.mocked(soporteService.crear).mockResolvedValue({ ...ticket, tipo: 'Cuentas y Permisos', titulo: 'Cuentas y Permisos', area_destino: 'ADMINISTRACION' });
  render(<MemoryRouter initialEntries={['/soporte']}><Routes><Route path="/soporte" element={<SoporteIncidencias />} /><Route path="/soporte/incidencias/:id" element={<p>Detalle creado</p>} /></Routes></MemoryRouter>);
  expect(await screen.findByText('INC-00007')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'EN ATENCIÓN' } });
  fireEvent.change(screen.getByLabelText('Prioridad'), { target: { value: '3' } });
  fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'pantalla' } });
  await waitFor(() => expect(soporteService.listar).toHaveBeenLastCalledWith(expect.objectContaining({ estado: 'EN ATENCIÓN', prioridad: 3, search: 'pantalla', offset: 0 }), expect.any(AbortSignal)));
  fireEvent.click(screen.getByRole('button', { name: 'Solicitar permisos a Administración' }));
  fireEvent.change(screen.getByLabelText('¿Qué tipo de problema es?'), { target: { value: 'Problemas de permisos' } });
  fireEvent.change(screen.getByLabelText('¿Qué pasa exactamente?'), { target: { value: 'Cuentas y Permisos' } });
  fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Pantalla de ayuda' } });
  fireEvent.change(screen.getByLabelText('Descripción breve'), { target: { value: 'Error al abrir la ayuda.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar a Administración' }));
  expect(await screen.findByText('Ticket INC-00007 registrado')).toBeInTheDocument();
  expect(screen.getByText(/se envió a Administración para su revisión/i)).toBeInTheDocument();
  expect(screen.queryByText('Detalle creado')).not.toBeInTheDocument();
  expect(soporteService.crear).toHaveBeenCalledWith(expect.objectContaining({ tipo: 'Cuentas y Permisos', descripcion: 'Error al abrir la ayuda.' }));
});

it('shows detail, saves replies and internal notes, and resolves the ticket', async () => {
  vi.mocked(soporteService.estado).mockResolvedValue({ ...ticket, estado: 'RESUELTA' });
  vi.mocked(soporteService.responder).mockImplementation(async (_id, contenido, interna) => ({ id_nota: interna ? 2 : 1, contenido, interna, fecha_creacion: ticket.fecha_creacion, autor: 'Soporte Técnico' }));
  render(<MemoryRouter initialEntries={['/soporte/incidencias/7']}><Routes><Route path="/soporte/incidencias/:id" element={<SoporteDetalle />} /></Routes></MemoryRouter>);
  expect(await screen.findByRole('heading', { name: 'Funcional' })).toBeInTheDocument();
  expect(screen.getAllByRole('option').map((option) => (option as HTMLOptionElement).value)).toEqual(['RECIBIDA', 'EN ATENCIÓN', 'RESUELTA']);
  fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Se corrigió la pantalla.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));
  expect(await screen.findByText('Se corrigió la pantalla.')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Nota privada.' } });
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Guardar nota interna' }));
  expect(await screen.findByText('Nota privada.')).toBeInTheDocument();
  expect(soporteService.responder).toHaveBeenLastCalledWith(7, 'Nota privada.', true);
  fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'RESUELTA' } });
  await waitFor(() => expect(screen.getByLabelText('Estado')).toHaveValue('RESUELTA'));
  expect(soporteService.estado).toHaveBeenCalledWith(7, 'RESUELTA');
});

it('retains a failed reply draft and reports loading failures without inventing tickets', async () => {
  vi.mocked(soporteService.responder).mockRejectedValue(new Error('No se pudo persistir.'));
  render(<MemoryRouter initialEntries={['/soporte/incidencias/7']}><Routes><Route path="/soporte/incidencias/:id" element={<SoporteDetalle />} /></Routes></MemoryRouter>);
  await screen.findByRole('heading', { name: 'Funcional' });
  fireEvent.change(screen.getByLabelText('Mensaje'), { target: { value: 'Conservar borrador' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar respuesta' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo persistir.');
  expect(screen.getByLabelText('Mensaje')).toHaveValue('Conservar borrador');
});

it('shows empty state without pagination controls when there are no technical incidents', async () => {
  vi.mocked(soporteService.listar).mockResolvedValue({ items: [], total: 0 });
  render(<MemoryRouter initialEntries={['/soporte']}><Routes><Route path="/soporte" element={<SoporteIncidencias />} /></Routes></MemoryRouter>);
  expect(await screen.findByText('Aún no hay incidencias técnicas')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Anterior' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Siguiente' })).not.toBeInTheDocument();
});

it('resets offset to 0 and shows empty state when a paginated page becomes empty', async () => {
  vi.mocked(soporteService.listar)
    .mockResolvedValueOnce({ items: [ticket], total: 31 })
    .mockResolvedValueOnce({ items: [{ ...ticket, id_incidencia: 8, ticket: 'INC-00008' }], total: 31 })
    .mockResolvedValue({ items: [], total: 0 });
  render(<MemoryRouter initialEntries={['/soporte']}><Routes><Route path="/soporte" element={<SoporteIncidencias />} /></Routes></MemoryRouter>);
  expect(await screen.findByText('INC-00007')).toBeInTheDocument();
  expect(screen.getByText('Mostrando 1–30 de 31')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
  expect(await screen.findByText('INC-00008')).toBeInTheDocument();
  expect(screen.getByText('Mostrando 31–31 de 31')).toBeInTheDocument();
  expect(soporteService.listar).toHaveBeenLastCalledWith(expect.objectContaining({ offset: 30 }), expect.any(AbortSignal));
  fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'sin-coincidencias' } });
  expect(await screen.findByText('No hay resultados para estos filtros')).toBeInTheDocument();
  await waitFor(() => expect(soporteService.listar).toHaveBeenLastCalledWith(expect.objectContaining({ offset: 0 }), expect.any(AbortSignal)));
  expect(screen.queryByRole('button', { name: 'Anterior' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Siguiente' })).not.toBeInTheDocument();
});
