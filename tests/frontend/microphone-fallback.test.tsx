import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clinicaService } from '../../frontend/src/modules/clinica/infrastructure/clinicalService';
import { SyllableIslandGame } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/SyllableIslandGame';
import { TurnsGameScreen } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/TurnsGameScreen';
import type { WordSpeech } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/WordParts';
import type { useFluencySpeech } from '../../frontend/src/modules/padre/presentation/Sessions/FluencyGames/useFluencySpeech';

const speech = { speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn(), notice: '' };
class Recorder { static isTypeSupported = () => true; }
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  vi.stubGlobal('MediaRecorder', Recorder);
  vi.stubGlobal('AudioContext', class {});
  vi.spyOn(clinicaService, 'getConsent').mockResolvedValue({ id_paciente: 1, consentido: true, estado: 'CONCEDIDO', tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA', fecha_concesion: '2026-01-01' });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe.each(['NotAllowedError', 'NotFoundError', 'unavailable'])('sin micrófono: %s', failure => {
  beforeEach(() => {
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: failure === 'unavailable' ? undefined : { getUserMedia: vi.fn().mockRejectedValue(new DOMException('falló', failure)) } });
  });

  it('permite terminar las conversaciones', async () => {
    const finish = vi.fn();
    render(<TurnsGameScreen patientId={1} speech={speech as ReturnType<typeof useFluencySpeech>} onBack={vi.fn()} onFinish={finish}/>);
    for (let i = 0; i < 3; i++) {
      click('Ya escuché'); click('Estoy listo'); click('Iniciar grabación');
      await waitFor(() => expect(screen.getByText(/micrófono/i, { selector: '.turns-game-transcript small' })).toBeInTheDocument());
      click(i === 2 ? /Terminar la ronda/ : /Siguiente conversación/);
    }
    expect(finish).toHaveBeenCalledOnce();
  });

  it('permite completar el nivel con palmadas manuales', async () => {
    render(<SyllableIslandGame patientId={1} speech={speech as WordSpeech} mode="gentle" muted={false} volume={.7} onVolume={vi.fn()} onMute={vi.fn()} onBack={vi.fn()} onComplete={vi.fn()}/>);
    click('Iniciar escucha de palmadas');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/micrófono/i));
    for (let round = 0; round < 3; round++) {
      for (let i = 0; i < 4 && !screen.queryByText(/¡Excelente!/); i++) { click('Añadir palmada'); click('Comprobar palmadas'); }
      expect(screen.getByText(/¡Excelente!/)).toBeInTheDocument(); click('Continuar');
    }
    expect(screen.getByText('¡Nivel completado!')).toBeInTheDocument();
  });
});

it('permite salir mientras el permiso sigue pendiente y detiene el stream tardío', async () => {
  let resolve!: (stream: MediaStream) => void;
  const stop = vi.fn();
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn(() => new Promise<MediaStream>(done => { resolve = done; })) } });
  render(<TurnsGameScreen patientId={1} speech={speech as ReturnType<typeof useFluencySpeech>} onBack={vi.fn()} onFinish={vi.fn()}/>);
  click('Ya escuché'); click('Estoy listo'); click('Iniciar grabación');
  await waitFor(() => expect(resolve).toBeDefined());
  click(/Seguir sin micrófono/);
  await act(async () => resolve({ getTracks: () => [{ stop }] } as unknown as MediaStream));
  expect(stop).toHaveBeenCalledOnce();
  expect(screen.getByText(/Conversación 2 de 3/)).toBeInTheDocument();
});

it('detiene la escucha sin palmadas después de diez segundos', async () => {
  vi.useFakeTimers();
  const stop = vi.fn();
  const close = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1));
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal('AudioContext', class {
    close = close;
    createMediaStreamSource() { return { connect: vi.fn() }; }
    createAnalyser() { return { fftSize: 1024, getFloatTimeDomainData: vi.fn() }; }
  });
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] }) } });
  const view = render(<SyllableIslandGame patientId={1} speech={speech as WordSpeech} mode="gentle" muted={false} volume={.7} onVolume={vi.fn()} onMute={vi.fn()} onBack={vi.fn()} onComplete={vi.fn()}/>);
  click('Iniciar escucha de palmadas');
  await act(async () => {});
  expect(screen.getByRole('button', { name: 'Detener escucha' })).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(10000));
  expect(screen.getByRole('status')).toHaveTextContent('No escuchamos ninguna palmada');
  expect(stop).toHaveBeenCalledOnce();
  expect(screen.getByRole('button', { name: 'Añadir palmada' })).toBeEnabled();
  view.unmount();
  vi.useRealTimers();
});
