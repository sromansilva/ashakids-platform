import { useEffect, useState } from 'react';
import { CheckCircle, FileText, Settings, Target } from 'lucide-react';
import {
  categoriaDeIncidencia,
  categoriasIncidencia,
  categoriasIncidenciaParaRol,
  variedadesIncidenciaParaRol,
  incidenciasService,
} from '@/modules/comunicacion/infrastructure/incidenciasService';
import type { Incidencia, RolIncidencia } from '@/modules/comunicacion/infrastructure/incidenciasService';
import { Btn } from './Btn';

export function getAutomaticAreaForTipo(
  tipo: string,
  role: 'PADRE' | 'TERAPEUTA' | 'ADMIN' | 'SOPORTE_TECNICO' = 'PADRE',
  hasRelatedTherapist = false,
): 'ADMINISTRACION' | 'TERAPEUTA' | 'SOPORTE_TECNICO' | null {
  if (role === 'SOPORTE_TECNICO') return 'ADMINISTRACION';
  const categoria = categoriaDeIncidencia(tipo);
  if (categoria === 'Problemas técnicos') return 'SOPORTE_TECNICO';
  if (categoria === 'Problemas de permisos') return role === 'ADMIN' ? 'SOPORTE_TECNICO' : 'ADMINISTRACION';
  if (categoria === 'Problemas de información') {
    if (['Paciente / Agenda', 'Seguimiento Terapéutico', 'Sesiones y Citas', 'Mundo ASHA'].includes(tipo)) {
      if (role === 'PADRE' && hasRelatedTherapist) return 'TERAPEUTA';
      return role === 'ADMIN' ? 'SOPORTE_TECNICO' : 'ADMINISTRACION';
    }
    return role === 'ADMIN' ? 'SOPORTE_TECNICO' : 'ADMINISTRACION';
  }
  return null;
}

interface IncidentFormProps {
  role?: RolIncidencia;
  submitIncident?: (body: {
    envio_id: string;
    tipo: string;
    titulo?: string;
    descripcion: string;
    area_destino?: 'ADMINISTRACION' | 'TERAPEUTA' | 'SOPORTE_TECNICO';
    id_terapeuta?: number | null;
  }) => Promise<Incidencia>;
  defaultTipo?: string;
  submitButtonText?: string;
  title?: string;
  subtitle?: string;
  hideHeader?: boolean;
  className?: string;
  onSuccess?: (inc: Incidencia) => void;
}

export function IncidentForm({
  role = 'PADRE',
  defaultTipo = '',
  submitButtonText = 'Enviar solicitud',
  title = 'Reportar incidencia',
  subtitle = 'Cuéntanos qué problema encontraste. El área correspondiente atenderá tu solicitud.',
  hideHeader = false,
  className = '',
  onSuccess,
  submitIncident = incidenciasService.crear,
}: IncidentFormProps) {
  const defaultCategory = categoriaDeIncidencia(defaultTipo) ?? '';
  const [categoria, setCategoria] = useState<keyof typeof categoriasIncidencia | ''>(defaultCategory);
  const [tipo, setTipo] = useState(defaultTipo);
  const variedades = categoria ? variedadesIncidenciaParaRol(role, categoria) : [];
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [envio, setEnvio] = useState(() => crypto.randomUUID());
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<number | null>(null);
  const [sentTicket, setSentTicket] = useState<string>('');
  const [error, setError] = useState('');
  const categoriasDisponibles = categoriasIncidenciaParaRol(role);

  const [hasRelatedTherapist, setHasRelatedTherapist] = useState(false);
  const [therapistLookupDone, setTherapistLookupDone] = useState(role !== 'PADRE');

  const fieldStyle =
    'block w-full min-h-11 rounded-2xl border-2 border-line bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-ink-4 focus:outline-hidden focus:border-violet-600 focus:ring-4 focus:ring-violet-100 disabled:opacity-60 transition-all';

  useEffect(() => {
    if (role !== 'PADRE') {
      setTherapistLookupDone(true);
      return;
    }
    setTherapistLookupDone(false);
    if (typeof incidenciasService.terapeutasRelacionados !== 'function') {
      setHasRelatedTherapist(false);
      setTherapistLookupDone(true);
      return;
    }
    let active = true;
    incidenciasService
      .terapeutasRelacionados()
      .then((data) => {
        if (active) setHasRelatedTherapist((data.previos || []).length > 0);
      })
      .catch(() => {
        if (active) setHasRelatedTherapist(false);
      })
      .finally(() => {
        if (active) setTherapistLookupDone(true);
      });
    return () => { active = false; };
  }, [role]);

  const changed = () => {
    setEnvio(crypto.randomUUID());
    setError('');
  };

  const resolvedArea = tipo ? getAutomaticAreaForTipo(tipo, role, hasRelatedTherapist) : null;
  const waitingForTherapist = role === 'PADRE' && ['Paciente / Agenda', 'Seguimiento Terapéutico', 'Sesiones y Citas', 'Mundo ASHA'].includes(tipo) && !therapistLookupDone;

  const isValid =
    !!tipo &&
    !!resolvedArea &&
    !!titulo.trim() &&
    !!descripcion.trim() &&
    !waitingForTherapist;

  return (
    <section className={`w-full ${className}`}>
      {!hideHeader && (
        <div className="mb-4">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink tracking-tight">{title}</h2>
          <p className="text-sm font-medium text-ink-2 mt-1 max-w-[75ch] leading-relaxed">{subtitle}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        <div className="asha-card p-5 sm:p-6">
          {sent !== null ? (
            <div role="status" className="rounded-2xl bg-ok-soft border-2 border-ok/25 p-5 text-ok-ink">
              <CheckCircle size={26} className="text-ok mb-2" aria-hidden="true" />
              <h3 className="font-display font-semibold text-xl">
                {sentTicket ? `Ticket ${sentTicket} registrado` : `Reporte #${sent} enviado`}
              </h3>
              <p className="text-sm mt-1 text-ok-ink">
                {role === 'SOPORTE_TECNICO'
                  ? 'La solicitud de acceso se envió a Administración para su revisión. Puedes seguir su estado y responder en la pestaña «Solicitudes a Administración».'
                  : 'Tu solicitud ha sido registrada exitosamente y asignada al área correspondiente. Puedes seguir su estado en tu historial.'}
              </p>
              <button
                type="button"
                className="min-h-11 mt-4 font-bold text-sm text-violet-600 underline hover:text-violet-700 cursor-pointer"
                onClick={() => {
                  setSent(null);
                  setSentTicket('');
                  setCategoria(defaultCategory);
                  setTipo(defaultTipo);
                  setTitulo('');
                  setDescripcion('');
                  changed();
                }}
              >
                Enviar otro reporte
              </button>
            </div>
          ) : (
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                if (sending || !isValid) return;
                setSending(true);
                setError('');
                try {
                  const result = await submitIncident({
                    envio_id: envio,
                    tipo,
                    titulo: titulo.trim(),
                    descripcion: descripcion.trim(),
                  });
                  setSent(result.id_incidencia);
                  if (result.ticket) setSentTicket(result.ticket);
                  if (onSuccess) onSuccess(result);
                } catch (cause) {
                  setError(
                    cause instanceof Error ? cause.message : 'No se pudo enviar el reporte. Intenta nuevamente.'
                  );
                } finally {
                  setSending(false);
                }
              }}
            >
              <div>
                <label htmlFor="incident-category" className="block text-xs font-bold text-ink mb-2">
                  ¿Qué tipo de problema es?
                </label>
                <select
                  id="incident-category"
                  required
                  disabled={sending}
                  value={categoria}
                  className={fieldStyle}
                  onChange={(e) => {
                    setCategoria(e.target.value as keyof typeof categoriasIncidencia);
                    setTipo('');
                    changed();
                  }}
                >
                  <option value="" disabled>
                    Selecciona una opción
                  </option>
                  {categoriasDisponibles.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              {!!categoria && (
                <div>
                  <label htmlFor="incident-type" className="block text-xs font-bold text-ink mb-2">
                    ¿Qué pasa exactamente?
                  </label>
                  <select
                    id="incident-type"
                    required
                    disabled={sending}
                    value={tipo}
                    className={fieldStyle}
                    onChange={(e) => {
                      setTipo(e.target.value);
                      changed();
                    }}
                  >
                    <option value="" disabled>Elige la opción que mejor lo describe</option>
                    {variedades.map((variedad) => <option key={variedad.value} value={variedad.value}>{variedad.label}</option>)}
                  </select>
                </div>
              )}

              {/* Mostrar el destinatario antes de enviar; el backend decide y valida la asignación. */}
              {!!tipo && (
                <div className="bg-surface-2 border-2 border-line p-4 rounded-2xl space-y-3">
                  <label htmlFor="incident-destination-area" className="block text-xs font-bold text-ink mb-2">
                    Área de destino
                  </label>
                  <input
                    id="incident-destination-area"
                    type="text"
                    readOnly
                    disabled
                    value={waitingForTherapist ? 'Consultando destino…' : resolvedArea === 'SOPORTE_TECNICO' ? 'Soporte Técnico' : resolvedArea === 'ADMINISTRACION' ? 'Administración' : 'Terapeuta relacionado'}
                    className={`${fieldStyle} bg-surface-2 text-ink font-bold cursor-not-allowed border-line-strong select-none`}
                  />
                  <p className="text-[11px] text-ink-2 font-medium mt-1.5">
                    {waitingForTherapist && 'Estamos identificando al terapeuta que atenderá la consulta.'}
                    {!waitingForTherapist && resolvedArea === 'SOPORTE_TECNICO' && 'Asignación automática: recibirá el reporte Soporte Técnico.'}
                    {!waitingForTherapist && resolvedArea === 'ADMINISTRACION' && 'Asignación automática: recibirá el reporte Administración.'}
                    {!waitingForTherapist && resolvedArea === 'TERAPEUTA' && 'Asignación automática: recibirá el reporte el terapeuta relacionado con tu familia.'}
                  </p>
                </div>
              )}

              <div>
                <label htmlFor="incident-title" className="block text-xs font-bold text-ink mb-2">
                  Título
                </label>
                <input
                  id="incident-title"
                  required
                  maxLength={120}
                  disabled={sending}
                  value={titulo}
                  className={fieldStyle}
                  placeholder="Ej.: El botón de guardar no responde"
                  onChange={(e) => {
                    setTitulo(e.target.value);
                    changed();
                  }}
                />
              </div>

              <div>
                <label htmlFor="incident-description" className="block text-xs font-bold text-ink mb-2">
                  Descripción breve
                </label>
                <textarea
                  id="incident-description"
                  required
                  maxLength={600}
                  rows={3}
                  disabled={sending}
                  value={descripcion}
                  className={`${fieldStyle} resize-y`}
                  aria-describedby="incident-help"
                  placeholder="Indica la sección, qué ocurrió y qué esperabas."
                  onChange={(e) => {
                    setDescripcion(e.target.value);
                    changed();
                  }}
                />
                <div className="flex items-center justify-between text-xs text-ink-3 mt-1.5 font-medium">
                  <span id="incident-help">Hasta 600 caracteres. Evita incluir contraseñas o información clínica.</span>
                  <span>{descripcion.length}/600</span>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-sm text-danger-ink bg-danger-soft border-2 border-danger/25 p-4 rounded-2xl">
                  {error} Tu borrador se conserva.
                </p>
              )}

              <div className="space-y-2">
                <Btn
                  type="submit"
                  disabled={sending || !isValid}
                  className="w-full sm:w-auto px-8"
                >
                  {sending ? 'Enviando…' : submitButtonText}
                </Btn>
                {!sending && !isValid && (
                  <p className="text-xs font-medium text-ink-3">
                    {!categoria
                      ? 'Elige qué tipo de problema es para continuar.'
                      : !tipo
                      ? 'Elige qué pasa exactamente para habilitar el envío.'
                      : waitingForTherapist
                      ? 'Consultando el destinatario…'
                      : 'Completa el título y la descripción para poder enviar.'}
                  </p>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Guía informativa lateral compacta */}
        <aside className="bg-orange-50 rounded-3xl border-2 border-orange-200 p-5">
          <div className="flex items-center gap-3.5 mb-4">
            <img
              src="/illustrations/optimized/step-account-v54-640-9a7c8a92d7.webp"
              alt="Ayuda"
              className="w-16 h-16 object-contain select-none shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-ink leading-tight">¡Nos ayudas a mejorar!</h2>
              <p className="text-xs text-ink-2 font-medium mt-0.5 leading-snug">
                Cuéntanos un poco más para revisar tu reporte.
              </p>
            </div>
          </div>

          <ol className="bg-surface rounded-2xl border-2 border-line divide-y divide-line px-3.5 py-1">
            <li className="py-2.5 flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                1
              </span>
              <div className="min-w-0">
                <p className="font-extrabold text-xs text-ink flex items-center gap-1.5">
                  <FileText size={13} className="text-violet-600 shrink-0" /> Indica la sección
                </p>
                <p className="text-xs text-ink-2 font-medium mt-0.5 leading-snug">
                  Menciona en qué parte de la plataforma ocurrió el problema.
                </p>
              </div>
            </li>

            <li className="py-2.5 flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                2
              </span>
              <div className="min-w-0">
                <p className="font-extrabold text-xs text-ink flex items-center gap-1.5">
                  <Target size={13} className="text-teal-700 shrink-0" /> ¿Qué esperabas?
                </p>
                <p className="text-xs text-ink-2 font-medium mt-0.5 leading-snug">
                  Ayúdanos a entender el comportamiento que consideras correcto.
                </p>
              </div>
            </li>

            <li className="py-2.5 flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-warn-soft text-warn-ink flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                3
              </span>
              <div className="min-w-0">
                <p className="font-extrabold text-xs text-ink flex items-center gap-1.5">
                  <Settings size={13} className="text-warn-ink shrink-0" /> Asignación automática
                </p>
                <p className="text-xs text-ink-2 font-medium mt-0.5 leading-snug">
                  Tu reporte llegará directo a Administración, Terapeuta o Soporte Técnico.
                </p>
              </div>
            </li>
          </ol>
        </aside>
      </div>
    </section>
  );
}
