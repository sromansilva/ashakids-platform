import { expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { renderRoute } from './helpers';
import { isMeetingUrl } from '@/shared/presentation/components/common/VirtualMeeting';
import { getDateKey, getWeekDays } from '@/modules/terapeuta/presentation/agenda/agendaLayout';

const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'X-Total-Count': String(Array.isArray(data) ? data.length : 1) } });
const day = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year:'numeric',month:'2-digit',day:'2-digit' }).format(new Date());
const patient = (id: number, name: string) => ({ id_paciente:id,id_tutor:1,nombres_paciente:name,apellidos_paciente:'Demostración',fecha_nacimiento:'2020-01-01',sexo:'Otro',activo:true });
const appointment = (id = 1, patientId = 1, name = 'Ana Demostración') => ({ id_reserva:id,id_paciente:patientId,id_terapeuta:1,id_tratamiento:null,tipo_cita:'INTRODUCTORIA',paciente_nombre:name,terapeuta_nombre:'Profesional Demostración',fecha_hora_inicio:day()+'T10:00:00-05:00',fecha_hora_fin:day()+'T10:40:00-05:00',modalidad:'VIRTUAL',estado_reserva:'CONFIRMADA',id_sesion:null,puede_editar:true,meet_url:null,meet_origen:null });
function mockApi(read: (path: string, init: RequestInit) => Response | undefined) {
  return vi.mocked(fetch).mockImplementation(async (input, init = {}) => read(new URL(String(input)).pathname.replace('/api/v1',''),init) ?? response([]));
}

it('accepts only HTTPS Google Meet links without custom ports or embedded credentials', () => {
  expect(isMeetingUrl('https://meet.google.com/abc-defg-hij')).toBe(true);
  expect(isMeetingUrl('https://meet.google.com.evil.example/abc')).toBe(false);
  expect(isMeetingUrl('https://user:pass@meet.google.com/abc')).toBe(false);
  expect(isMeetingUrl('https://meet.google.com:8443/abc')).toBe(false);
  expect(isMeetingUrl('http://meet.google.com/abc')).toBe(false);
});

it('separates siblings in the agenda and preserves completed appointment details', async () => {
  sessionStorage.clear();
  const a = {...appointment(), estado_reserva:'COMPLETADA', meet_url:'https://meet.google.com/abc-defg-hij', meet_origen:'AUTOMATICA'};
  const b = appointment(2,2,'Luis Demostración');
  mockApi(path => path === '/pacientes' ? response([patient(1,'Ana'),patient(2,'Luis')]) : path === '/citas' ? response([a,b]) : path === '/citas/1' ? response(a) : path === '/citas/2' ? response(b) : undefined);
  renderRoute('/padre/agenda','PADRE');
  fireEvent.click(await screen.findByRole('button',{name:/Ana Demostración.*Completada/}));
  expect(await screen.findByText(/Consulta introductoria · Completada/)).toBeInTheDocument();
  // La familia no recibe enlace de Meet cuando la reunión terminó.
  expect(await screen.findByText('Esta reunión ya terminó.')).toBeInTheDocument();
  expect(screen.queryByRole('link',{name:'Abrir reunión de Google Meet'})).not.toBeInTheDocument();
  expect(screen.queryByRole('button',{name:'Compartir enlace de Google Meet'})).not.toBeInTheDocument();
  expect(screen.queryByRole('button',{name:'Cancelar cita'})).not.toBeInTheDocument();
  fireEvent.click(screen.getByLabelText(/Elegir perfil: Ana/));
  fireEvent.click(screen.getByRole('button', { name: /Luis/ }));
  expect(await screen.findByRole('button',{name:/Luis Demostración.*Confirmada/})).toBeInTheDocument();
  expect(screen.queryByText(/Consulta introductoria · Completada/)).not.toBeInTheDocument();
  expect(screen.queryByRole('button',{name:/Ana Demostración.*Completada/})).not.toBeInTheDocument();
});

it('solicita consentimiento en una cita de terapia si el tutor aun no ha decidido', async () => {
  const a = { ...appointment(), tipo_cita: 'TERAPIA' };
  mockApi(path => path === '/pacientes' ? response([patient(1, 'Ana')])
    : path === '/citas' ? response([a])
    : path === '/citas/1' ? response(a)
    : path === '/clinica/consentimientos/1' ? response({
      id_paciente: 1,
      consentido: false,
      estado: 'NO_SOLICITADO',
      tipo_consentimiento: 'EVALUACION_FONOLOGICA_IA',
      fecha_concesion: null,
    })
    : undefined);
  renderRoute('/padre/agenda', 'PADRE');
  fireEvent.click(await screen.findByRole('button', { name: /Ana Demostración.*Confirmada/ }));
  expect(await screen.findByRole('dialog', { name: '¿Autorizas una prueba breve de voz?' })).toBeInTheDocument();
});

it('counts only future appointments and exposes running sessions separately', async () => {
  const future = {...appointment(),fecha_hora_inicio:new Date(Date.now()+60000).toISOString(),fecha_hora_fin:new Date(Date.now()+2700000).toISOString()};
  const past = {...appointment(2),fecha_hora_inicio:new Date(Date.now()-3600000).toISOString(),fecha_hora_fin:new Date(Date.now()-900000).toISOString()};
  mockApi(path => path === '/citas' ? response([future,past]) : path === '/sesiones' ? response([{id_sesion:1,estado_sesion:'EN_CURSO',asistencia:null,cita:past}]) : undefined);
  renderRoute('/terapeuta','TERAPEUTA');
  await screen.findByRole('button',{name:'Continuar atención'});
  expect(screen.getByText('Pacientes atendidos').parentElement).toHaveTextContent('0');
  expect(screen.getByText('Citas por comenzar hoy').parentElement).toHaveTextContent('1');
  expect(screen.getAllByRole('button',{name:'Ver en agenda'})).toHaveLength(1);
});

it('opens completed professional attention from the agenda without offering cancellation', async () => {
  const a = {...appointment(),estado_reserva:'COMPLETADA'};
  mockApi(path => path === '/citas' ? response([a]) : path === '/citas/1' ? response(a) : undefined);
  renderRoute('/terapeuta/agenda','TERAPEUTA');
  fireEvent.click(await screen.findByRole('button',{name:/Abrir cita: Ana .*10:00/}));
  const dialog = await screen.findByRole('dialog',{name:'Detalle de la atención'});
  expect(screen.queryByRole('button',{name:'Cancelar sesión'})).not.toBeInTheDocument();
  fireEvent.keyDown(dialog,{key:'Escape'});
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('stacks pending appointment details and actions for narrow agenda layouts', async () => {
  const pending = {...appointment(), estado_reserva:'PENDIENTE', paciente_nombre:'Teodoro Muestra'};
  mockApi(path => path === '/citas' ? response([pending]) : undefined);
  renderRoute('/terapeuta/agenda','TERAPEUTA');

  const title = await screen.findByRole('heading',{name:'Citas pendientes del flujo anterior'});
  const row = title.closest('section')?.querySelector('li');
  expect(row).toHaveClass('grid-cols-1','sm:flex');
  expect(within(row as HTMLElement).getByText('Teodoro Muestra')).toBeInTheDocument();

  const actions = within(row as HTMLElement).getByRole('group',{name:'Acciones para Teodoro Muestra'});
  expect(actions).toHaveClass('flex-wrap');
  expect(within(actions).getByRole('button',{name:'Aceptar'})).toBeInTheDocument();
  expect(within(actions).getByRole('button',{name:'Rechazar'})).toBeInTheDocument();
});

it('shows the agenda empty state and keeps the schedule action available', async () => {
  mockApi(path => path === '/citas' ? response([]) : undefined);
  renderRoute('/terapeuta/agenda','TERAPEUTA');

  expect(await screen.findByText('No tienes citas esta semana')).toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Configurar horarios'})).toBeInTheDocument();
});

it('keeps full appointment details in the week list until the wide-desktop grid breakpoint', async () => {
  const a = {...appointment(),paciente_nombre:'Teodoro Muestra'};
  mockApi(path => path === '/citas' ? response([a]) : path === '/citas/1' ? response(a) : undefined);
  renderRoute('/terapeuta/agenda','TERAPEUTA');

  const grid = await screen.findByRole('region',{name:'Calendario semanal'});
  expect(grid.parentElement).toHaveClass('hidden','xl:block');
  const mobileLegend = screen.getByRole('group',{name:'Leyenda de bloqueos'});
  const weekList = mobileLegend.closest('.xl\\:hidden');
  expect(weekList).toBeInTheDocument();
  expect(within(weekList as HTMLElement).getByText('Teodoro Muestra')).toBeInTheDocument();
  expect(within(weekList as HTMLElement).getByText('Confirmada')).toBeInTheDocument();
});

it('announces agenda loading while intercepted requests are pending', () => {
  vi.mocked(fetch).mockImplementation(() => new Promise(() => undefined));
  const view = renderRoute('/terapeuta/agenda','TERAPEUTA');

  expect(document.querySelector('main[data-role="terapeuta"][aria-busy="true"]')).toBeInTheDocument();
  view.unmount();
});

it('shows an agenda error and retries after an intercepted server failure', async () => {
  let citaReads = 0;
  mockApi(path => {
    if (path !== '/citas') return undefined;
    citaReads += 1;
    return citaReads === 1 ? response({detail:'Error ficticio'},503) : response([]);
  });
  renderRoute('/terapeuta/agenda','TERAPEUTA');

  expect(await screen.findByText('No se pudo cargar la agenda')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Reintentar'}));
  await waitFor(() => expect(citaReads).toBeGreaterThan(1));
  expect(await screen.findByText('No tienes citas esta semana')).toBeInTheDocument();
});

it('moves focus across week days and opens the focused day appointment with Enter', async () => {
  const tuesday = getWeekDays(new Date())[1];
  if (!tuesday) throw new Error('No se pudo determinar el martes de la semana actual.');
  const date = getDateKey(tuesday);
  const a = {...appointment(),fecha_hora_inicio:`${date}T10:00:00-05:00`,fecha_hora_fin:`${date}T10:40:00-05:00`};
  mockApi(path => path === '/citas' ? response([a]) : path === '/citas/1' ? response(a) : undefined);
  renderRoute('/terapeuta/agenda','TERAPEUTA');

  const calendar = await screen.findByRole('region',{name:'Calendario semanal'});
  const days = within(calendar).getAllByRole('button',{name:/^Seleccionar /});
  const monday = days[0];
  const tuesdayButton = days[1];
  if (!monday || !tuesdayButton) throw new Error('Faltan botones de día en la rejilla semanal.');

  fireEvent.keyDown(monday,{key:'ArrowRight'});
  expect(tuesdayButton).toHaveFocus();
  expect(tuesdayButton).toHaveAttribute('aria-pressed','true');
  fireEvent.keyDown(tuesdayButton,{key:'Enter'});
  expect(await screen.findByRole('dialog',{name:/Detalle de la/})).toBeInTheDocument();
});

it('filters persisted attendance by Lima month without counting scheduled or absent sessions as attended', async () => {
  const year = new Date().getFullYear();
  const session = (id: number, month: number, state: string, attendance: string | null) => ({id_sesion:id,cita:{...appointment(),fecha_hora_inicio:`${year}-${String(month).padStart(2,'0')}-01T10:00:00-05:00`},estado_sesion:state,asistencia:attendance});
  mockApi(path => path === '/sesiones' ? response([session(1,1,'FINALIZADA','ASISTIO'),session(2,2,'FINALIZADA','ASISTIO'),session(3,2,'FINALIZADA','NO_ASISTIO'),session(4,2,'PROGRAMADA',null)]) : undefined);
  renderRoute('/terapeuta/analiticas','TERAPEUTA');
  await waitFor(() => expect(screen.getByText('Sesiones atendidas').parentElement).toHaveTextContent('2'));
  expect(screen.getByText('Pacientes atendidos').parentElement).toHaveTextContent('1');
  fireEvent.change(screen.getByLabelText('Mes'),{target:{value:'2'}});
  await waitFor(() => expect(screen.getByText('Sesiones atendidas').parentElement).toHaveTextContent('1'));
  expect(screen.getByText('Inasistencias').parentElement).toHaveTextContent('1');
});

it('keeps a meeting draft after server rejection and publishes only after real success', async () => {
  let saved: string | null = null;
  let fail = true;
  const a = appointment();
  const calls = mockApi((path, init) => {
    if(path === '/citas') return response([a]);
    if(path === '/citas/1') return response({...a,meet_url:saved});
    if(path === '/citas/1/reunion' && init.method === 'PUT') {
      if(fail) return response({detail:'Conflicto sintético'},409);
      saved = JSON.parse(String(init.body)).meet_url;
      return response({...a,meet_url:saved});
    }
  });
  renderRoute('/admin/citas','ADMIN');
  fireEvent.click(await screen.findByRole('button',{name:'Detalle'}));
  fireEvent.click(await screen.findByRole('button',{name:'Compartir enlace de Google Meet'}));
  const url = 'https://meet.google.com/abc-defg-hij';
  fireEvent.change(screen.getByLabelText('Enlace de Google Meet'),{target:{value:url}});
  fireEvent.click(screen.getByRole('button',{name:'Guardar enlace'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Conflicto sintético');
  expect(screen.getByDisplayValue(url)).toBeInTheDocument();
  expect(screen.queryByRole('link',{name:'Abrir reunión de Google Meet'})).not.toBeInTheDocument();
  fail = false;
  fireEvent.click(screen.getByRole('button',{name:'Guardar enlace'}));
  expect(await screen.findByRole('link',{name:'Abrir reunión de Google Meet'})).toHaveAttribute('href',url);
  expect(screen.getByText(/Enlace compartido por el profesional/)).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('button',{name:'Guardar enlace'})).not.toBeInTheDocument());
  expect(calls.mock.calls.filter(([,init]) => init?.method === 'PUT')).toHaveLength(2);
});
