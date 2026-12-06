import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { PatientClinicalHistory } from '@/modules/terapeuta/presentation/TerapeutaPacientes/PatientClinicalHistory';

vi.mock('@/shared/application/hooks/useRemoteData', () => ({
  useRemote: () => ({
    data: [{
      id_sesion: 9001,
      id_reserva: 5001,
      estado_sesion: 'FINALIZADA',
      asistencia: 'ASISTIO',
      reporte_disponible: false,
      cita: {
        id_paciente: 501,
        fecha_hora_inicio: '2026-10-10T10:00:00Z',
        terapeuta_nombre: 'Terapeuta de prueba',
      },
    }],
    error: null,
    isPending: false,
    isSuccess: true,
    refetch: vi.fn(),
  }),
}));

vi.mock('@/shared/presentation/components/common/SessionActions', () => ({
  SessionActions: () => <div>Acciones de sesión</div>,
}));

it('mantiene el destino de aria-controls en el DOM y lo expone al expandir la sesión', () => {
  render(<PatientClinicalHistory patientId={501} />);

  const trigger = screen.getByRole('button', { name: /Sesión #9001/ });
  const panelId = trigger.getAttribute('aria-controls');
  expect(panelId).toBeTruthy();

  const panel = document.getElementById(panelId!);
  expect(panel).not.toBeNull();
  expect(panel).toHaveAttribute('hidden');

  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(panel).toBeVisible();
  expect(screen.getByText('Acciones de sesión')).toBeVisible();

  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(panel).toHaveAttribute('hidden');
});
