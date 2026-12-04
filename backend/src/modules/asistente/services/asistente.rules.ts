import type { AsistenteRole, Tema } from '../domain/asistente.types.js';

export function respuestaPorReglas(pregunta: string, role: AsistenteRole, tema?: Tema): string {
  const t = `${tema ?? ''} ${pregunta}`.toLowerCase();
  if (/avance|evoluci[oó]n|diagn[oó]stic|trastorno|progreso|s[ií]ntoma/.test(t)) return 'Para conversar sobre el progreso o la salud, consulta al terapeuta. Puedes revisar los reportes disponibles en la plataforma.';
  if (/plan.*(terap|cl[ií]nic|tratamiento)|objetivos/.test(t)) return 'Los objetivos del plan los define el terapeuta. Puedes consultar los reportes disponibles y conversar con él si tienes dudas.';
  if (/agenda|cita|sesion|sesión/.test(t)) return 'Abre Agenda en tu panel para consultar las citas disponibles y programadas.';
  if (/especialista|terapeuta|psic[oó]logo/.test(t)) return role === 'PADRE' ? 'Abre Terapeutas en tu panel familiar para consultar el directorio de especialistas.' : 'Puedes usar tu panel profesional para consultar la información disponible.';
  if (/mensaje|comunic/.test(t)) return 'Abre el Centro de Mensajes para comunicarte y coordinar tus dudas.';
  if (/actividade|juego|mundo/.test(t)) return 'Entra a Mundo ASHA para explorar las actividades. Si tienes dudas sobre cuáles realizar, consulta al terapeuta.';
  if (/reporte|informe/.test(t)) return role === 'TERAPEUTA' ? 'Abre Reportes en tu panel profesional para consultar y preparar reportes. Las decisiones clínicas corresponden al profesional.' : 'Abre Reportes en tu panel familiar para consultar los informes disponibles. Tu terapeuta puede explicarte su contenido.';
  if (/pago|pagar|cobro|tarjeta|precio|factur|costo/.test(t)) return 'Para consultas sobre pagos o costos, comunícate con el equipo de AshaKids.';
  return 'Puedo orientarte para usar la agenda, los reportes, las actividades y los mensajes. Cuéntame qué sección necesitas encontrar, sin compartir datos personales.';
}
