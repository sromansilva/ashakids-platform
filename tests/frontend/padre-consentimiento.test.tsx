import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { clinicaService } from '@/modules/clinica/infrastructure/clinicalService';
import { PadreConsentimiento } from '@/modules/padre/presentation/journey/PadreConsentimiento';

const mockChildren = [
  { id_paciente: 11, nombres_paciente: 'Mateo', apellidos_paciente: 'Pérez' },
  { id_paciente: 12, nombres_paciente: 'Sofía', apellidos_paciente: 'Pérez' },
];

vi.mock('@/modules/padre/application/useSelectedFamilyPatient', () => ({
  useSelectedFamilyPatient: () => ({
    patients: {
      isPending: false,
      isSuccess: true,
      error: null,
      refetch: vi.fn(),
    },
    children: mockChildren,
  }),
}));

beforeEach(() => {
  vi.restoreAllMocks();
});

function renderConsentimiento() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  vi.spyOn(clinicaService, 'getConsent').mockImplementation(async (patientId: number) => ({
    id_paciente: patientId,
    consentido: patientId === 11,
    estado: patientId === 11 ? 'CONCEDIDO' : 'NO_SOLICITADO',
    tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA',
    fecha_concesion: null,
  }));

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <PadreConsentimiento go={vi.fn()} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it('muestra descripción breve completa, acordeón con retención de 30 días y tarjetas por cada hijo', async () => {
  renderConsentimiento();

  expect(
    screen.getByText('El permiso de voz es opcional y se configura por hijo para sesiones clínicas y juegos.'),
  ).toBeInTheDocument();

  const toggle = screen.getByRole('button', { name: /Cómo usamos el audio/i });
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(toggle).toHaveAttribute('aria-controls', 'consent-audio-info');
  const infoPanel = document.getElementById('consent-audio-info');
  expect(infoPanel).not.toBeNull();
  expect(infoPanel).toHaveAttribute('hidden');

  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  expect(infoPanel).not.toHaveAttribute('hidden');

  expect(screen.getByText(/El permiso es opcional, se guarda por hijo y puede revocarse en cualquier momento\./i)).toBeInTheDocument();
  expect(screen.getByText(/El audio se procesa temporalmente para obtener una transcripción y no se guarda como archivo\./i)).toBeInTheDocument();
  expect(screen.getByText(/En sesiones clínicas, la transcripción queda sujeta a revisión del terapeuta, no se divulga antes de que el profesional la confirme y se elimina tras 30 días desde que se registra la evaluación/i)).toBeInTheDocument();
  expect(screen.getByText(/En juegos de voz, la transcripción del intento se elimina tras 30 días desde que se registra el intento, preservando el progreso, el puntaje y las estrellas\./i)).toBeInTheDocument();

  await waitFor(() => {
    expect(clinicaService.getConsent).toHaveBeenCalledWith(11);
    expect(clinicaService.getConsent).toHaveBeenCalledWith(12);
  });

  expect(screen.getByText('Mateo Pérez')).toBeInTheDocument();
  expect(screen.getByText('Sofía Pérez')).toBeInTheDocument();
});

it('pide confirmación antes de revocar, cancelar no muta y confirmar revoca solo al hijo seleccionado', async () => {
  renderConsentimiento();
  const grantSpy = vi.spyOn(clinicaService, 'grantConsent').mockResolvedValue({
    id_paciente: 11,
    consentido: false,
    estado: 'REVOCADO',
    tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA',
    fecha_concesion: null,
  });

  await waitFor(() => {
    expect(screen.getByRole('button', { name: /Revocar autorización/i })).toBeInTheDocument();
  });

  fireEvent.click(screen.getByRole('button', { name: /Revocar autorización/i }));
  expect(screen.getByRole('dialog', { name: /Revocar autorización de Mateo Pérez/i })).toBeInTheDocument();
  expect(grantSpy).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: /Cancelar/i }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(grantSpy).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: /Revocar autorización/i }));
  fireEvent.click(screen.getByRole('button', { name: /Confirmar revocación/i }));

  await waitFor(() => {
    expect(grantSpy).toHaveBeenCalledTimes(1);
    expect(grantSpy).toHaveBeenCalledWith({
      id_paciente: 11,
      tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA',
      estado: 'REVOCADO',
    });
  });

  expect(screen.getAllByText('Sin autorización')).toHaveLength(2);
});
