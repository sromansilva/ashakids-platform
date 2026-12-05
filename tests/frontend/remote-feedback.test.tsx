import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ApiError } from '@/core/api/client';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';

it('muestra un mensaje amable en errores HTTP 5xx y conserva el reintento', () => {
  const retry = vi.fn();
  render(<RemoteFeedback error={new ApiError('Error HTTP 500: Internal Server Error', 500)} retry={retry} />);

  expect(screen.getByRole('alert')).toHaveTextContent('No pudimos completar la solicitud por un problema del servidor.');
  expect(screen.queryByText(/Error HTTP|Internal Server Error/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  expect(retry).toHaveBeenCalledOnce();
});

it('conserva el mensaje operativo redactado de un error 5xx', () => {
  render(<RemoteFeedback error={new ApiError('Fallo 503: vuelve a intentar en unos minutos.', 503)} />);

  expect(screen.getByRole('alert')).toHaveTextContent('Fallo 503: vuelve a intentar en unos minutos.');
});

it('mantiene una explicación entendible para errores de conexión', () => {
  render(<RemoteFeedback error={new ApiError('No hay conexión con el servidor.', 0)} />);

  expect(screen.getByRole('alert')).toHaveTextContent('No hay conexión con el servidor.');
  expect(screen.queryByText(/Error HTTP/)).not.toBeInTheDocument();
});

it('reemplaza errores técnicos de red por una explicación clara', () => {
  render(<RemoteFeedback error={new Error('Failed to fetch')} />);

  expect(screen.getByRole('alert')).toHaveTextContent('No hay conexión con el servidor.');
  expect(screen.queryByText('Failed to fetch')).not.toBeInTheDocument();
});

it('usa el copy del servidor para errores HTTP 5xx crudos', () => {
  render(<RemoteFeedback error={new Error('Error HTTP 502: Bad Gateway')} />);

  expect(screen.getByRole('alert')).toHaveTextContent('No pudimos completar la solicitud por un problema del servidor.');
  expect(screen.queryByText(/Error HTTP|Bad Gateway/)).not.toBeInTheDocument();
});

it('conserva el copy de reintento de descarga redactado por ReportDownload', () => {
  const message = 'No hay conexión. Vuelve a descargar el reporte cuando el servidor esté disponible.';
  render(<RemoteFeedback error={new Error(message)} />);

  expect(screen.getByRole('alert')).toHaveTextContent(message);
});

it('usa el fallback para errores sin mensaje informativo', () => {
  render(<RemoteFeedback error={{}} />);

  expect(screen.getByRole('alert')).toHaveTextContent('No se pudo completar la solicitud.');
});
