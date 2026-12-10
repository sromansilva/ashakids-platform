import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext } from '@/modules/auth/application/AuthContext';
import type { SemanticRole, User } from '@/modules/auth/domain/auth';
import { TherapistVoiceAIWidget } from '@/shared/presentation/components/common/TherapistVoiceAIWidget';
import { FamilyPhoneticCaptureWidget } from '@/shared/presentation/components/common/FamilyPhoneticCaptureWidget';
import { ClinicalReportEditor, emptyReport } from '@/shared/presentation/components/common/ClinicalReportEditor';
import { FamilyAppointmentDetail } from '@/shared/presentation/components/common/FamilyAppointmentDetail';
import { FamilyLiveSessions } from '@/modules/padre/presentation/dashboard/FamilyLiveSessions';
import { renderRoute } from './helpers';
import { sessionsService } from '@/modules/clinica/infrastructure/clinicalService';
import { VoiceLevelTracker, NO_VOICE_MESSAGE } from '@/shared/application/audio/voiceSignal';
import { encodeArticulationResult } from '@/shared/application/articulationReportEntries';
import { presentarInformeParaFamilia } from '../../backend/src/modules/clinica/services/phoneticIndicators.ts';

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

function renderAs(ui: ReactElement, role: SemanticRole) {
  const user: User = { id_usuario: 1, codigo_usuario: 'test', nombres: 'Usuario', apellidos: 'Prueba', rol: role, roles: [role], activo: true, email: 'test@example.invalid' };
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <AuthContext.Provider value={{ user, role, isAuthenticated: true, isLoading: false, login: vi.fn(), logout: vi.fn(), refreshUser: vi.fn() }}>
          {ui}
        </AuthContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const pendingRow = (id: number, word: string, transcript: string, session = 7) => ({
  id_evaluacion: id, id_sesion: session, id_paciente: 3, fonema_objetivo: '/rr/', palabra_objetivo: word,
  transcripcion_detectada: transcript, estado: 'PENDIENTE_REVISION', similitud_texto_porcentaje: 60,
  tipo_error_sugerido: 'OMISION', hipotesis_sugerida: 'Posible rotacismo',
});

describe('muestras pendientes tras recargar', () => {
  it.each(['VIRTUAL', 'PRESENCIAL'])('ofrece la muestra familiar solo en modalidad %s', async (modalidad) => {
    vi.mocked(fetch).mockImplementation(async (input) => {
      const path = new URL(String(input)).pathname.replace('/api/v1', '');
      if (path === '/clinica/consentimientos/3') return json({ consentido: true, estado: 'CONCEDIDO' });
      if (path === '/sesiones/7') return json({ id_sesion: 7, cita: { modalidad } });
      return json([]);
    });
    renderAs(<TherapistVoiceAIWidget sessionId={7} patientId={3} />, 'TERAPEUTA');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Grabar en este dispositivo' })).toBeEnabled());
    if (modalidad === 'VIRTUAL') expect(await screen.findByRole('button', { name: 'Solicitar muestra en dispositivo familiar' })).toBeEnabled();
    else await waitFor(() => expect(screen.queryByRole('button', { name: 'Solicitar muestra en dispositivo familiar' })).not.toBeInTheDocument());
  });
  it('lista varias pendientes de la sesión con su indicador etiquetado y permite descartar una', async () => {
    const reviews: Array<{ path: string; body: string }> = [];
    vi.mocked(fetch).mockImplementation(async (input, init = {}) => {
      const path = new URL(String(input)).pathname.replace('/api/v1', '');
      if (path === '/clinica/consentimientos/3') return json({ consentido: true, estado: 'CONCEDIDO' });
      if (path === '/clinica/evaluaciones-fonologicas/3') {
        return json([
          pendingRow(11, 'carro', 'caro'),
          pendingRow(12, 'rosa', 'osa'),
          pendingRow(13, 'carro', 'caro', 99),
          { ...pendingRow(14, 'carro', 'carro'), estado: 'CONFIRMADO_TERAPEUTA' },
        ]);
      }
      if (init.method === 'PATCH') { reviews.push({ path, body: String(init.body) }); return json({ id_evaluacion: 11, estado: 'DESCARTADO' }); }
      return json([]);
    });
    renderAs(<TherapistVoiceAIWidget sessionId={7} patientId={3} />, 'TERAPEUTA');
    expect(await screen.findByText('Muestras pendientes de revisión (2)')).toBeInTheDocument();
    expect(screen.getAllByTestId('pending-phonetic-review')).toHaveLength(2);
    expect(screen.getAllByText('Indicador de apoyo · sin validación clínica')).toHaveLength(2);
    expect(screen.getAllByText('Posible rotacismo').length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: 'Descartar transcripción' })[0]);
    await waitFor(() => expect(reviews).toHaveLength(1));
    expect(reviews[0].path).toBe('/evaluaciones-fonologicas/11/revision'.replace('/evaluaciones', '/clinica/evaluaciones'));
    expect(JSON.parse(reviews[0].body)).toMatchObject({ estado: 'DESCARTADO' });
    expect(await screen.findByText('Muestra descartada; no se añadió al reporte.')).toBeInTheDocument();
  });

  it('al confirmar entrega el resultado al informe sin la hipótesis y exige observación y resultado', async () => {
    const onConfirm = vi.fn();
    vi.mocked(fetch).mockImplementation(async (input, init = {}) => {
      const path = new URL(String(input)).pathname.replace('/api/v1', '');
      if (path === '/clinica/consentimientos/3') return json({ consentido: true, estado: 'CONCEDIDO' });
      if (path === '/clinica/evaluaciones-fonologicas/3') return json([pendingRow(11, 'carro', 'caro')]);
      if (init.method === 'PATCH') return json({ id_evaluacion: 11, estado: 'CONFIRMADO_TERAPEUTA' });
      return json([]);
    });
    renderAs(<TherapistVoiceAIWidget sessionId={7} patientId={3} onConfirmResult={onConfirm} />, 'TERAPEUTA');
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmar y pegar en el informe' }));
    expect(await screen.findByText(/Corrige la transcripción, registra una observación/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Observación del terapeuta'), { target: { value: 'Omitió la vibrante.' } });
    fireEvent.change(screen.getByLabelText(/Resultado del objetivo observado/), { target: { value: 'EN_PROCESO' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar y pegar en el informe' }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1));
    const pasted = onConfirm.mock.calls[0][0];
    expect(pasted.similitud_apoyo).toBe(60);
    expect(JSON.stringify(pasted)).not.toContain('Posible rotacismo');
  });
});

describe('señal sin voz', () => {
  it('el criterio reutiliza el umbral del medidor (42 dB)', () => {
    const silence = new VoiceLevelTracker();
    silence.push(new Float32Array(4096).fill(0.0004));
    expect(silence.hasVoice).toBe(false);
    expect(silence.peakDb).toBeLessThan(42);
    const voice = new VoiceLevelTracker();
    voice.push(Float32Array.from({ length: 4096 }, (_, index) => Math.sin(index / 8) * 0.4));
    expect(voice.hasVoice).toBe(true);
    voice.reset();
    expect(voice.hasVoice).toBe(false);
    expect(NO_VOICE_MESSAGE).toBe('No se escuchó voz con claridad. Vuelve a grabar.');
  });
});

describe('editor del reporte', () => {
  it('explica qué falta para firmar y pide confirmación antes de firmar', async () => {
    let signed = 0;
    let estadoSesion = 'EN_CURSO';
    vi.mocked(fetch).mockImplementation(async (input, init = {}) => {
      const path = new URL(String(input)).pathname.replace('/api/v1', '');
      if (path === '/sesiones/5/reporte/firmar' && init.method === 'POST') { signed += 1; return json({ estado_reporte: 'FIRMADO' }); }
      if (path === '/sesiones/5') return json({ id_sesion: 5, estado_sesion: estadoSesion, asistencia: 'ASISTIO' });
      return json([]);
    });
    const incomplete = { ...emptyReport, observaciones_iniciales: 'Obs', objetivos_trabajados: 'Obj', proximos_pasos: 'Casa' };
    const view = renderAs(<ClinicalReportEditor id={5} initial={incomplete} />, 'TERAPEUTA');
    expect(screen.getByRole('button', { name: 'Firmar y publicar reporte' })).toBeDisabled();
    expect(screen.getByRole('note', { name: 'Qué falta para firmar' })).toHaveTextContent('Elige el nivel de apoyo (1–5)');
    view.unmount();

    // Con la sesión aún en curso no se puede firmar, aunque el reporte esté completo.
    const enCurso = renderAs(<ClinicalReportEditor id={5} initial={{ ...incomplete, nivel_ayuda: 'Ayuda moderada' }} />, 'TERAPEUTA');
    await waitFor(() => expect(screen.getByRole('note', { name: 'Qué falta para firmar' })).toHaveTextContent(/finalizada/));
    expect(screen.getByRole('button', { name: 'Firmar y publicar reporte' })).toBeDisabled();
    enCurso.unmount();

    estadoSesion = 'FINALIZADA';
    renderAs(<ClinicalReportEditor id={5} initial={{ ...incomplete, nivel_ayuda: 'Ayuda moderada' }} />, 'TERAPEUTA');
    const sign = screen.getByRole('button', { name: 'Firmar y publicar reporte' });
    await waitFor(() => expect(sign).toBeEnabled());
    fireEvent.click(sign);
    expect(signed).toBe(0);
    expect(screen.getByRole('alertdialog')).toHaveTextContent('irreversible');
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(signed).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'Firmar y publicar reporte' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sí, firmar y publicar' }));
    await waitFor(() => expect(signed).toBe(1));
  });
});

describe('familia: reporte, errores y estados', () => {
  it('un 404 del reporte aún no publicado es un estado vacío; otros errores se siguen propagando', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(json({ error: 'El reporte estará disponible cuando el terapeuta lo firme.' }, 404));
    await expect(sessionsService.report(9)).resolves.toBeNull();
    vi.mocked(fetch).mockResolvedValueOnce(json({ error: 'Falla del servidor' }, 500));
    await expect(sessionsService.report(9)).rejects.toMatchObject({ status: 500 });
  });

  it('el detalle de la cita usa etiquetas legibles y avisa de la sesión en curso sin mostrar error 404', async () => {
    const now = Date.now();
    const appointment = {
      id_reserva: 4, id_paciente: 3, id_terapeuta: 2, id_tratamiento: null, tipo_cita: 'TERAPIA', paciente_nombre: 'Ana', terapeuta_nombre: 'Luis',
      fecha_hora_inicio: new Date(now - 10 * 60_000).toISOString(), fecha_hora_fin: new Date(now + 30 * 60_000).toISOString(), modalidad: 'VIRTUAL', localizacion: null,
      estado_reserva: 'CONFIRMADA', estado_sesion: 'EN_CURSO', id_sesion: 9, meet_url: 'https://meet.google.com/abc-defg-hij', fecha_creacion: '2026-11-01T00:00:00Z',
    };
    vi.mocked(fetch).mockImplementation(async (input) => {
      const path = new URL(String(input)).pathname.replace('/api/v1', '');
      if (path === '/citas/4') return json(appointment);
      if (path === '/sesiones/9') return json({ id_sesion: 9, id_reserva: 4, cita: appointment, reporte_disponible: true, estado_sesion: 'EN_CURSO', asistencia: null, fecha_hora_inicio_real: null, fecha_hora_fin_real: null });
      if (path === '/sesiones/9/reporte') return json({ error: 'El reporte estará disponible cuando el terapeuta lo firme.' }, 404);
      if (path === '/sesiones/9/evaluacion-fonema/capturas-familia/pendiente') return json({ captura_id: 'abc', palabra_objetivo: 'carro', fonema_objetivo: '/rr/', estado: 'SOLICITADA' });
      if (path === '/sesiones/9/plan') return json(null);
      return json([]);
    });
    renderAs(<FamilyAppointmentDetail id={4} cancel={() => undefined} />, 'PADRE');
    expect(await screen.findByText(/Sesión de terapia · Confirmada/)).toBeInTheDocument();
    expect(screen.queryByText(/CONFIRMADA/)).not.toBeInTheDocument();
    const notice = await screen.findByTestId('family-session-notice');
    await waitFor(() => expect(notice).toHaveTextContent('Graba la palabra «carro»'));
    expect(notice).toHaveTextContent('Grabar ahora');
    expect(screen.getByRole('link', { name: /Entrar a la reunión/ })).toHaveAttribute('href', 'https://meet.google.com/abc-defg-hij');
    expect(screen.queryByText(/Error HTTP 404/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Un terapeuta puede iniciar un plan/)).not.toBeInTheDocument();
  });
});

describe('formateador del reporte para la familia', () => {
  it('convierte la entrada técnica en una frase clara y no toca el texto de origen', () => {
    const stored = encodeArticulationResult({
      objetivo_articulacion: 'Observación del objetivo /rr/', palabra_esperada: 'carro', transcripcion_tentativa: 'caro',
      resultado_revisado: 'Mejoró con apoyo. Transcripción revisada: "carro". Resultado del objetivo en esta muestra: en proceso.',
      archivo_origen: 'Micrófono de este dispositivo durante la sesión', inicio_segundo: 0, fin_segundo: 2.82, similitud_apoyo: 75,
    });
    const family = presentarInformeParaFamilia(`Texto libre.\n\n${stored}`);
    expect(family).toBe('Texto libre.\n\nPalabra practicada: Carro. Resultado: en proceso. Observación: Mejoró con apoyo.');
    expect(stored).toContain('[Resultado de articulación: análisis clínico]');
    expect(stored).toContain('Indicador de apoyo · sin validación clínica: 75 %');
  });
});

describe('avisos a la familia', () => {
  const live = (id: number, patient: string, meetUrl: string | null = null) => ({
    id_reserva: id, id_paciente: id, id_terapeuta: 2, id_tratamiento: null, tipo_cita: 'TERAPIA', paciente_nombre: patient, terapeuta_nombre: 'Terapeuta de prueba',
    fecha_hora_inicio: `2026-11-${String(id - 20).padStart(2, '0')}T15:00:00Z`, fecha_hora_fin: `2026-11-${String(id - 20).padStart(2, '0')}T15:40:00Z`, modalidad: 'VIRTUAL', localizacion: null,
    estado_reserva: 'CONFIRMADA', estado_sesion: 'EN_CURSO', id_sesion: id + 100, meet_url: meetUrl, fecha_creacion: '2026-11-01T00:00:00Z',
  });
  const notice = (id: number, tipo: string, titulo: string, reservationId: number, readAt: string | null = null) => ({
    id_notificacion: id, tipo, titulo, texto: titulo, id_reserva: reservationId, id_conversacion: null,
    fecha_creacion: '2026-11-10T15:00:00Z', leida_en: readAt, meet_url: null,
    sesion_en_curso: true,
  });
  const appointmentPage = (items: ReturnType<typeof live>[], total: number) => new Response(JSON.stringify(items), {
    headers: { 'Content-Type': 'application/json', 'X-Total-Count': String(total) },
  });
  function CurrentPath() {
    const location = useLocation();
    return <output data-testid="current-path">{location.pathname}{location.search}</output>;
  }

  it('explica cuando falla la consulta de sesiones y permite reintentar hasta obtener un resultado vacío', async () => {
    let appointmentCalls = 0;
    vi.mocked(fetch).mockImplementation(async (input) => {
      const path = new URL(String(input)).pathname.replace('/api/v1', '');
      if (path === '/citas') {
        appointmentCalls += 1;
        if (appointmentCalls === 1) return json({ error: 'Servicio temporalmente no disponible' }, 503);
        return appointmentPage([], 0);
      }
      return json([]);
    });

    renderAs(<FamilyLiveSessions />, 'PADRE');
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar las sesiones en curso.');
    expect(appointmentCalls).toBe(1);

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar sesiones en curso' }));
    await waitFor(() => expect(appointmentCalls).toBe(2));
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Reintentar sesiones en curso' })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId('family-session-notice')).not.toBeInTheDocument());
  });

  it('carga todas las páginas filtradas, una tarjeta por cita y usa el aviso asociado al abrirla', async () => {
    const requests: URL[] = [];
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = new URL(String(input));
      const path = url.pathname.replace('/api/v1', '');
      requests.push(url);
      if (path === '/citas') {
        return url.searchParams.get('offset') === '0'
          ? appointmentPage([live(31, 'Ana Prueba', 'https://meet.google.com/abc-defg-hij'), live(32, 'Luis Prueba', 'https://example.invalid/fake')], 3)
          : appointmentPage([live(33, 'Ana Prueba')], 3);
      }
      if (path === '/notificaciones') {
        return json({ items: [
          notice(101, 'SESION_INICIADA', 'Aviso de sesión de Ana', 31),
          notice(102, 'MUESTRA_SOLICITADA', 'Palabra objetivo privada', 32),
        ], total: 2, sin_leer: 2 });
      }
      if (path === '/pacientes') return new Response(JSON.stringify([{ id_paciente: 1, id_tutor: 1, nombres_paciente: 'Ana', apellidos_paciente: 'Prueba', fecha_nacimiento: '2020-01-01', sexo: 'F', activo: true }]), { headers: { 'Content-Type': 'application/json', 'X-Total-Count': '1' } });
      if (path === '/pacientes/1/juegos') return json({ mundos: [] });
      return json([]);
    });
    renderAs(<><FamilyLiveSessions /><CurrentPath /></>, 'PADRE');
    const banner = await screen.findByTestId('family-session-notice');
    await waitFor(() => expect(within(banner).getAllByTestId(/family-session-(31|32|33)/)).toHaveLength(3));
    expect(requests.filter((url) => url.pathname.endsWith('/citas')).map((url) => url.searchParams.get('offset'))).toEqual(['0', '2']);
    expect(requests.filter((url) => url.pathname.endsWith('/citas')).every((url) => url.searchParams.get('limit') === '100')).toBe(true);
    expect(requests.filter((url) => url.pathname.endsWith('/citas')).every((url) => url.searchParams.get('solo_sesiones_en_curso') === 'true')).toBe(true);
    expect(within(banner).getAllByRole('button', { name: /Ver la cita de/ })).toHaveLength(3);
    expect(within(banner).getAllByRole('link', { name: /Entrar a la reunión de/ })).toHaveLength(1);
    expect(within(banner).getByRole('link', { name: /Entrar a la reunión de Ana/ })).toHaveAttribute('href', 'https://meet.google.com/abc-defg-hij');
    expect(within(banner).queryByText('Palabra objetivo privada')).not.toBeInTheDocument();
    fireEvent.click(await within(screen.getByTestId('family-session-32')).findByRole('button', { name: /Grabar ahora/ }));
    await waitFor(() => expect(screen.getByTestId('current-path')).toHaveTextContent('/padre/agenda?cita=32&aviso=102'));
    fireEvent.click(within(screen.getByTestId('family-session-33')).getByRole('button', { name: /Ver la cita de/ }));
    await waitFor(() => expect(screen.getByTestId('current-path')).toHaveTextContent('/padre/agenda?cita=33'));
    fireEvent.click(within(screen.getByTestId('family-session-31')).getByRole('button', { name: /Ver la cita de/ }));
    await waitFor(() => expect(screen.getByTestId('current-path')).toHaveTextContent('/padre/agenda?cita=31&aviso=101'));
  });

  it('mantiene la cita visible si falla la bandeja y permite reintentar las solicitudes de muestra', async () => {
    let notificationCalls = 0;
    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = new URL(String(input));
      const path = url.pathname.replace('/api/v1', '');
      if (path === '/citas') return appointmentPage([live(31, 'Ana Prueba', 'https://meet.google.com/abc-defg-hij')], 1);
      if (path === '/notificaciones') {
        notificationCalls += 1;
        if (notificationCalls === 1) return json({ error: 'Servicio temporalmente no disponible' }, 503);
        return json({ items: [notice(101, 'MUESTRA_SOLICITADA', 'Aviso de muestra', 31)], total: 1, sin_leer: 1 });
      }
      return json([]);
    });

    renderAs(<FamilyLiveSessions />, 'PADRE');
    const banner = await screen.findByTestId('family-session-notice');
    expect(within(banner).getByRole('heading', { name: 'Sesión de Ana en curso' })).toBeInTheDocument();
    expect(await within(banner).findByRole('alert')).toHaveTextContent('Tus citas siguen disponibles.');
    fireEvent.click(within(banner).getByRole('button', { name: 'Reintentar solicitudes de muestra' }));
    expect(await within(banner).findByRole('button', { name: /Grabar ahora/ })).toBeInTheDocument();
    await waitFor(() => expect(notificationCalls).toBe(2));
  });

  it('las notificaciones críticas llevan a la cita con la acción concreta', async () => {
    vi.mocked(fetch).mockImplementation(async (input) => {
      const path = new URL(String(input)).pathname.replace('/api/v1', '');
      if (path === '/notificaciones') {
        return json({ items: [
          notice(1, 'MUESTRA_SOLICITADA', 'Tu terapeuta pidió una muestra de voz', 3),
          notice(2, 'REPORTE_PUBLICADO', 'Tu terapeuta publicó el reporte', 3),
          { ...notice(3, 'SESION_INICIADA', 'Tu terapeuta inició la reunión', 3), meet_url: 'https://meet.google.com/abc-defg-hij' },
        ], total: 3, sin_leer: 3 });
      }
      return json([]);
    });
    renderRoute('/padre/config', 'PADRE');
    fireEvent.click(await screen.findByRole('button', { name: /Notificaciones, 3 sin leer/ }));
    expect(await screen.findByRole('button', { name: 'Grabar ahora' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver reporte' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar a la reunión' })).toHaveAttribute('href', 'https://meet.google.com/abc-defg-hij');
  });
});

describe('revocación de consentimiento en tiempo real', () => {
  it('si el consentimiento se revoca antes de grabar, no llama getUserMedia ni inicia captura', async () => {
    let consentCalls = 0;
    const postPaths: string[] = [];
    const getUserMedia = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    vi.mocked(fetch).mockImplementation(async (input, init = {}) => {
      const path = new URL(String(input)).pathname.replace('/api/v1', '');
      if (init.method === 'POST') postPaths.push(path);
      if (path === '/clinica/consentimientos/3') {
        consentCalls += 1;
        return consentCalls === 1
          ? json({ consentido: true, estado: 'CONCEDIDO' })
          : json({ consentido: false, estado: 'REVOCADO' });
      }
      if (path === '/sesiones/7') return json({ id_sesion: 7, cita: { modalidad: 'PRESENCIAL' } });
      return json([]);
    });

    renderAs(<TherapistVoiceAIWidget sessionId={7} patientId={3} />, 'TERAPEUTA');
    const recordButton = screen.getByRole('button', { name: 'Grabar en este dispositivo' });
    await waitFor(() => expect(recordButton).toBeEnabled());

    fireEvent.click(recordButton);
    expect(await screen.findByText(/El tutor debe otorgar el consentimiento de voz/)).toBeInTheDocument();
    expect(consentCalls).toBe(2);
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(postPaths).toEqual([]);
  });

  it('si el consentimiento se revoca antes de solicitar muestra familiar, no envía la solicitud', async () => {
    let consentCalls = 0;
    const postPaths: string[] = [];

    vi.mocked(fetch).mockImplementation(async (input, init = {}) => {
      const path = new URL(String(input)).pathname.replace('/api/v1', '');
      if (init.method === 'POST') postPaths.push(path);
      if (path === '/clinica/consentimientos/3') {
        consentCalls += 1;
        return consentCalls === 1
          ? json({ consentido: true, estado: 'CONCEDIDO' })
          : json({ consentido: false, estado: 'REVOCADO' });
      }
      if (path === '/sesiones/7') return json({ id_sesion: 7, cita: { modalidad: 'VIRTUAL' } });
      return json([]);
    });

    renderAs(<TherapistVoiceAIWidget sessionId={7} patientId={3} />, 'TERAPEUTA');
    const familyButton = await screen.findByRole('button', { name: 'Solicitar muestra en dispositivo familiar' });
    await waitFor(() => expect(familyButton).toBeEnabled());

    fireEvent.click(familyButton);
    expect(await screen.findByText(/El tutor debe otorgar el consentimiento de voz/)).toBeInTheDocument();
    expect(consentCalls).toBe(2);
    expect(postPaths).toEqual([]);
  });
});

describe('captura familiar después del claim del servidor', () => {
  const previousMediaDevices = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');

  afterEach(() => {
    if (previousMediaDevices) Object.defineProperty(navigator, 'mediaDevices', previousMediaDevices);
    else Reflect.deleteProperty(navigator, 'mediaDevices');
  });

  const captureId = '00000000-0000-4000-8000-000000000009';
  const pendingCapture = {
    id_sesion: 9,
    id_usuario: 2,
    captura_id: captureId,
    palabra_objetivo: 'carro',
    fonema_objetivo: '/rr/',
    estado: 'SOLICITADA',
    id_usuario_familia: null,
  };

  it('revalida y reclama antes de abrir el micrófono, y libera la solicitud si se deniega el permiso', async () => {
    const events: string[] = [];
    const getUserMedia = vi.fn(async () => {
      events.push('micrófono');
      throw new DOMException('Permission denied', 'NotAllowedError');
    });
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
    vi.mocked(fetch).mockImplementation(async (input) => {
      const path = new URL(String(input)).pathname.replace('/api/v1', '');
      if (path === `/sesiones/9/evaluacion-fonema/capturas-familia/pendiente`) return json(pendingCapture);
      if (path.endsWith(`/${captureId}/iniciar`)) {
        events.push('claim');
        return json({ ...pendingCapture, estado: 'EN_CAPTURA', id_usuario_familia: 1 });
      }
      if (path.endsWith(`/${captureId}/liberar`)) {
        events.push('liberar');
        return json(pendingCapture);
      }
      if (path.endsWith(`/${captureId}/paquetes`)) events.push('paquete');
      return json([]);
    });

    renderAs(<FamilyPhoneticCaptureWidget sessionId={9} patientName="Nina" />, 'PADRE');
    fireEvent.click(await screen.findByRole('button', { name: 'Iniciar prueba de voz' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/la solicitud quedó disponible para reintentar/i);
    await waitFor(() => expect(events).toEqual(['claim', 'micrófono', 'liberar']));
    expect(events.indexOf('claim')).toBeLessThan(events.indexOf('micrófono'));
    expect(events).not.toContain('paquete');
    expect(await screen.findByRole('button', { name: 'Iniciar prueba de voz' })).toBeEnabled();
  });

  it('rechaza la captura si el servidor detecta consentimiento revocado sin abrir el micrófono', async () => {
    const events: string[] = [];
    const getUserMedia = vi.fn(async () => {
      events.push('micrófono');
      return {} as MediaStream;
    });
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
    vi.mocked(fetch).mockImplementation(async (input) => {
      const path = new URL(String(input)).pathname.replace('/api/v1', '');
      if (path === `/sesiones/9/evaluacion-fonema/capturas-familia/pendiente`) return json(pendingCapture);
      if (path.endsWith(`/${captureId}/iniciar`)) {
        events.push('claim');
        return json({ error: 'El consentimiento de voz fue revocado.' }, 409);
      }
      return json([]);
    });

    renderAs(<FamilyPhoneticCaptureWidget sessionId={9} patientName="Nina" />, 'PADRE');
    fireEvent.click(await screen.findByRole('button', { name: 'Iniciar prueba de voz' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/no se abrió el micrófono/i);
    expect(events).toEqual(['claim']);
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it('muestra estado vacío solo en 200/null y distingue 403, 404 y errores de red con reintento', async () => {
    let mode: 'empty' | '403' | '404' | 'network' = 'empty';
    let calls = 0;
    vi.mocked(fetch).mockImplementation(async (input) => {
      const path = new URL(String(input)).pathname.replace('/api/v1', '');
      if (path === '/sesiones/9/evaluacion-fonema/capturas-familia/pendiente') {
        calls += 1;
        if (mode === 'empty') return json(null, 200);
        if (mode === '403') return json({ error: 'Acceso denegado' }, 403);
        if (mode === '404') return json({ error: 'Sesión no encontrada' }, 404);
        throw new TypeError('Failed to fetch');
      }
      return json([]);
    });

    const emptyView = renderAs(<FamilyPhoneticCaptureWidget sessionId={9} patientName="Nina" />, 'PADRE');
    expect(await screen.findByText('Tu terapeuta no ha pedido una muestra hoy.')).toBeInTheDocument();
    emptyView.unmount();

    mode = '403';
    const forbiddenView = renderAs(<FamilyPhoneticCaptureWidget sessionId={9} patientName="Nina" />, 'PADRE');
    const forbiddenAlert = await screen.findByRole('alert');
    expect(forbiddenAlert).toHaveTextContent(/no se pudo verificar el acceso/i);
    expect(screen.queryByText('Tu terapeuta no ha pedido una muestra hoy.')).not.toBeInTheDocument();
    const callsBeforeRetry = calls;
    fireEvent.click(within(forbiddenAlert).getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(calls).toBeGreaterThan(callsBeforeRetry));
    forbiddenView.unmount();

    mode = '404';
    const notFoundView = renderAs(<FamilyPhoneticCaptureWidget sessionId={9} patientName="Nina" />, 'PADRE');
    const notFoundAlert = await screen.findByRole('alert');
    expect(notFoundAlert).toHaveTextContent(/sesión no está disponible/i);
    expect(screen.queryByText('Tu terapeuta no ha pedido una muestra hoy.')).not.toBeInTheDocument();
    notFoundView.unmount();

    mode = 'network';
    renderAs(<FamilyPhoneticCaptureWidget sessionId={9} patientName="Nina" />, 'PADRE');
    const networkAlert = await screen.findByRole('alert');
    expect(networkAlert).toHaveTextContent(/no pudimos consultar si hay una solicitud pendiente/i);
    expect(within(networkAlert).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});
