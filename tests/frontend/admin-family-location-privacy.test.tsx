import { afterEach, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { AdminCuentasCrearModal } from '@/modules/admin/presentation/AdminCuentasCrearModal';
import type { CrearPadrePayload, CrearTerapeutaPayload, RegistroHijo } from '@/modules/auth/domain/auth';

const previousGeolocation = Object.getOwnPropertyDescriptor(navigator, 'geolocation');

afterEach(() => {
  if (previousGeolocation) Object.defineProperty(navigator, 'geolocation', previousGeolocation);
  else Reflect.deleteProperty(navigator, 'geolocation');
  vi.restoreAllMocks();
});

function renderFamilyAccount(initialAddress: string) {
  function Harness() {
    const [formPadre, setFormPadre] = useState<CrearPadrePayload>({
      nombres: 'Ana',
      apellidos: 'Prueba',
      email: 'ana@example.test',
      numero_documento: '12345678',
      direccion: initialAddress,
      hijos: [],
    });
    const [formTerapeuta, setFormTerapeuta] = useState<CrearTerapeutaPayload>({ nombres: '', apellidos: '', email: '' });
    const [child, setChild] = useState<RegistroHijo>({ nombres_paciente: '', apellidos_paciente: '', fecha_nacimiento: '', sexo: 'Masculino' });

    return (
      <>
        <output data-testid="saved-address">{formPadre.direccion}</output>
        <AdminCuentasCrearModal
          isOpen
          tab="PADRE"
          errorBanner={null}
          formPadre={formPadre}
          formTerapeuta={formTerapeuta}
          setFormPadre={setFormPadre}
          setFormTerapeuta={setFormTerapeuta}
          hijoEnEdicion={child}
          setHijoEnEdicion={setChild}
          submitting={false}
          onClose={vi.fn()}
          onCrear={vi.fn()}
        />
      </>
    );
  }

  render(<Harness />);
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
}

it('keeps the typed address intact and stores only rounded, removable coordinates', () => {
  const getCurrentPosition = vi.fn((success: PositionCallback) => {
    success({ coords: { latitude: -12.046374, longitude: -77.042793 } } as GeolocationPosition);
  });
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition } });

  renderFamilyAccount('Calle Sol 123');
  const address = screen.getByLabelText('Dirección domiciliaria');
  expect(address).toHaveValue('Calle Sol 123');

  fireEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación actual' }));

  expect(address).toHaveValue('Calle Sol 123');
  expect(screen.getByTestId('saved-address')).toHaveTextContent('Calle Sol 123 · Ubicación aproximada: -12.046, -77.043');
  expect(screen.getByText('-12.046, -77.043')).toBeInTheDocument();
  expect(screen.getByText(/se redondea a una referencia de aproximadamente 100 m/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Quitar ubicación aproximada' }));
  expect(screen.getByTestId('saved-address')).toHaveTextContent('Calle Sol 123');
  expect(screen.queryByText('-12.046, -77.043')).not.toBeInTheDocument();
});

it('does not truncate a long address when rounded coordinates would exceed the field limit', () => {
  const longAddress = 'A'.repeat(180);
  const getCurrentPosition = vi.fn((success: PositionCallback) => {
    success({ coords: { latitude: 1.234567, longitude: 2.345678 } } as GeolocationPosition);
  });
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition } });

  renderFamilyAccount(longAddress);
  const address = screen.getByLabelText('Dirección domiciliaria');
  fireEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación actual' }));

  expect(address).toHaveValue(longAddress);
  expect(screen.getByTestId('saved-address')).toHaveTextContent(longAddress);
  const locationStatus = screen.getByText(/La ubicación no se agregó para conservar la dirección completa/i);
  expect(locationStatus).toHaveAttribute('role', 'status');
  expect(screen.queryByText('1.235, 2.346')).not.toBeInTheDocument();
});

it('does not restore coordinates when a pending location request resolves after removal', () => {
  let resolvePosition: PositionCallback | null = null;
  const getCurrentPosition = vi.fn((success: PositionCallback) => {
    resolvePosition = success;
  });
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition } });

  renderFamilyAccount('Calle Sol 123 · Ubicación aproximada: -12.046, -77.043');
  fireEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación actual' }));
  expect(getCurrentPosition).toHaveBeenCalledOnce();

  fireEvent.click(screen.getByRole('button', { name: 'Quitar ubicación aproximada' }));
  expect(screen.getByTestId('saved-address')).toHaveTextContent('Calle Sol 123');

  act(() => {
    resolvePosition?.({ coords: { latitude: -12.0504, longitude: -77.0506 } } as GeolocationPosition);
  });

  expect(screen.getByTestId('saved-address')).toHaveTextContent('Calle Sol 123');
  expect(screen.queryByText('-12.046, -77.043')).not.toBeInTheDocument();
  expect(screen.queryByText('-12.050, -77.051')).not.toBeInTheDocument();
});
