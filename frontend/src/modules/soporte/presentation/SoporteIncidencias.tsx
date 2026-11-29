import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { soporteService } from '../infrastructure/soporteService';
import { estadosSoporte, type TicketSoporte } from '../domain/soporte';
import { IncidentForm } from '@/shared/presentation/components/common/IncidentForm';
import { Search, RefreshCw, PlusCircle, XCircle, ChevronLeft, ChevronRight, Inbox, Clock, CheckCircle2 } from 'lucide-react';

const fieldInput = 'rounded-xl border border-ak-border bg-white px-3.5 py-2.5 text-sm text-ak-text focus:border-ak-accent focus:outline-hidden focus:ring-1 focus:ring-ak-accent';

const COLUMNS: { key: string; title: string; subtitle: string; icon: typeof Inbox }[] = [
  { key: 'RECIBIDA', title: 'Nuevo ticket', subtitle: 'Esperando atención', icon: Inbox },
  { key: 'EN ATENCIÓN', title: 'En proceso', subtitle: 'En atención técnica', icon: Clock },
  { key: 'RESUELTA', title: 'Resuelto', subtitle: 'Casos cerrados', icon: CheckCircle2 },
];

function PriorityBadge({ priority }: { priority: number }) {
  if (priority === 3) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-700">
        <span aria-hidden="true">↑</span> Alta
      </span>
    );
  }
  if (priority === 2) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
        <span aria-hidden="true">—</span> Media
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-700">
      <span aria-hidden="true">↓</span> Baja
    </span>
  );
}

function TicketCard({ ticket }: { ticket: TicketSoporte }) {
  return (
    <Link
      to={`/soporte/incidencias/${ticket.id_incidencia}`}
      className="group block min-w-0 rounded-2xl border border-ak-border bg-white p-5 shadow-xs hover:border-ak-accent/50 hover:shadow-md transition-all focus-visible:outline-2 focus-visible:outline-ak-accent"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-black text-ak-accent tracking-wide">{ticket.ticket}</span>
        <PriorityBadge priority={ticket.prioridad} />
      </div>
      <h2 className="mt-2.5 text-sm font-extrabold text-ak-text group-hover:text-ak-accent transition-colors">
        {ticket.tipo}
      </h2>
      <p className="mt-1.5 line-clamp-3 break-words text-xs text-ak-text-muted leading-relaxed">
        {ticket.descripcion}
      </p>
      <div className="mt-3.5 pt-2.5 border-t border-ak-border flex items-center justify-between text-[11px] font-bold text-ak-text-subtle">
        <span className="capitalize">{ticket.estado}</span>
        <span>{new Date(ticket.fecha_creacion).toLocaleDateString('es-PE')}</span>
      </div>
    </Link>
  );
}

export function SoporteIncidencias() {
  const [search, setSearch] = useState('');
  const [estado, setEstado] = useState('');
  const [prioridad, setPrioridad] = useState('');
  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<TicketSoporte[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [activeTabMobile, setActiveTabMobile] = useState<string>('ALL');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    soporteService
      .listar(
        {
          search,
          estado: estado || undefined,
          prioridad: prioridad ? Number(prioridad) : undefined,
          offset,
          limit: 30,
        },
        controller.signal
      )
      .then((data) => {
        if (!Array.isArray(data.items) || typeof data.total !== 'number') {
          throw new Error('Respuesta inválida de la bandeja de soporte.');
        }
        if (!controller.signal.aborted) {
          setItems(data.items);
          setTotal(data.total);
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setItems([]);
          setError(cause instanceof Error ? cause.message : 'No se pudo cargar la bandeja.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [search, estado, prioridad, offset, refresh]);

  // Sort items within each group: High (3) precedes Medium (2) and Low (1)
  const sortedItems = [...items].sort((a, b) => b.prioridad - a.prioridad);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-ak-text tracking-tight">Incidencias técnicas</h1>
          <p className="mt-1.5 text-sm text-ak-text-muted">
            Atiende y resuelve los problemas técnicos asignados a Soporte.
          </p>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-2xl bg-ak-accent px-5 py-3 font-bold text-white shadow-md shadow-amber-900/20 hover:bg-ak-accent-hover transition-colors"
          onClick={() => setCreating(!creating)}
        >
          {creating ? <XCircle size={17} /> : <PlusCircle size={17} />}
          <span>{creating ? 'Cerrar formulario' : 'Solicitar permisos'}</span>
        </button>
      </div>

      {creating && (
        <IncidentForm
          role="SOPORTE_TECNICO"
          title="Solicitud de permisos o acceso"
          subtitle="Selecciona el permiso que necesitas o describe un problema de acceso. Administración revisará la solicitud; no incluyas contraseñas ni datos clínicos."
          submitButtonText="Enviar a Administración"
          submitIncident={soporteService.crear}
        />
      )}

      {/* Filter and Search Bar */}
      <form
        className="flex flex-wrap items-end gap-3 rounded-2xl border border-ak-border bg-white p-4 shadow-xs"
        onSubmit={(event) => event.preventDefault()}
      >
        <label className="flex flex-1 min-w-[200px] flex-col gap-1.5 text-xs font-bold text-ak-text">
          Buscar
          <div className="relative">
            <input
              className={`w-full pr-9 ${fieldInput}`}
              value={search}
              maxLength={150}
              onChange={(event) => {
                setSearch(event.target.value);
                setOffset(0);
              }}
              placeholder="Ticket, tipo o descripción"
            />
            <Search size={15} className="absolute right-3 top-3 text-ak-text-subtle pointer-events-none" />
          </div>
        </label>

        <label className="flex min-w-[150px] flex-col gap-1.5 text-xs font-bold text-ak-text">
          Estado
          <select
            className={fieldInput}
            value={estado}
            onChange={(event) => {
              setEstado(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">Todos</option>
            {estadosSoporte.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <label className="flex min-w-[130px] flex-col gap-1.5 text-xs font-bold text-ak-text">
          Prioridad
          <select
            className={fieldInput}
            value={prioridad}
            onChange={(event) => {
              setPrioridad(event.target.value);
              setOffset(0);
            }}
          >
            <option value="">Todas</option>
            <option value="3">Alta</option>
            <option value="2">Media</option>
            <option value="1">Baja</option>
          </select>
        </label>

        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-xl border border-ak-border bg-white px-4 py-2.5 text-xs font-extrabold text-ak-accent hover:bg-ak-accent-soft/30 transition-colors"
          onClick={() => setRefresh((value) => value + 1)}
        >
          <RefreshCw size={14} />
          Actualizar
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-700">
          {error}
        </p>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm font-bold text-ak-text-muted" role="status">
          Cargando incidencias…
        </div>
      ) : !error && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-ak-text-muted">
              Mostrando {items.length} de {total} incidencias
            </p>
          </div>

          {!items.length ? (
            <div className="rounded-3xl border border-ak-border bg-white p-12 text-center shadow-xs">
              <Inbox size={40} className="mx-auto text-ak-text-subtle mb-3" />
              <p className="text-base font-extrabold text-ak-text">No hay incidencias que coincidan con los filtros.</p>
              <p className="text-xs text-ak-text-muted mt-1">Prueba ajustando el término de búsqueda o limpiando los selectores.</p>
            </div>
          ) : estado ? (
            /* Vista de lista simple si el usuario filtró por un estado concreto */
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {sortedItems.map((ticket) => (
                <TicketCard key={ticket.id_incidencia} ticket={ticket} />
              ))}
            </div>
          ) : (
            /* Vista Kanban por columnas cuando se muestran todos los estados */
            <div>
              {/* Selector de pestañas móvil */}
              <div className="mb-4 flex gap-1.5 rounded-2xl border border-ak-border bg-white p-1.5 lg:hidden">
                <button
                  type="button"
                  onClick={() => setActiveTabMobile('ALL')}
                  className={`flex-1 rounded-xl py-2 text-xs font-black transition-all ${
                    activeTabMobile === 'ALL'
                      ? 'bg-ak-accent text-white shadow-xs'
                      : 'text-ak-text-muted hover:bg-slate-50'
                  }`}
                >
                  Todas ({items.length})
                </button>
                {COLUMNS.map((col) => {
                  const count = items.filter((t) => t.estado === col.key).length;
                  return (
                    <button
                      key={col.key}
                      type="button"
                      onClick={() => setActiveTabMobile(col.key)}
                      className={`flex-1 rounded-xl py-2 text-xs font-black transition-all ${
                        activeTabMobile === col.key
                          ? 'bg-ak-accent text-white shadow-xs'
                          : 'text-ak-text-muted hover:bg-slate-50'
                      }`}
                    >
                      {col.title} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Tablero Kanban responsivo */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {COLUMNS.map((col) => {
                  const colItems = sortedItems.filter((t) => t.estado === col.key);
                  const isVisibleOnMobile = activeTabMobile === 'ALL' || activeTabMobile === col.key;
                  const Icon = col.icon;

                  return (
                    <div
                      key={col.key}
                      className={`flex flex-col rounded-3xl border border-ak-border bg-slate-50/70 p-4 shadow-2xs ${
                        isVisibleOnMobile ? 'block' : 'hidden lg:flex'
                      }`}
                    >
                      {/* Cabecera de Columna Kanban */}
                      <div className="mb-4 flex items-center justify-between border-b border-ak-border pb-3 px-1">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-ak-accent-soft text-ak-accent">
                            <Icon size={14} />
                          </span>
                          <div>
                            <h3 className="text-sm font-black text-ak-text">{col.title}</h3>
                            <p className="text-[10px] font-bold text-ak-text-subtle">{col.subtitle}</p>
                          </div>
                        </div>
                        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-white border border-ak-border px-2 text-xs font-black text-ak-text shadow-2xs">
                          {colItems.length}
                        </span>
                      </div>

                      {/* Lista de Tarjetas en Columna */}
                      <div className="space-y-3 flex-1 min-h-[120px]">
                        {colItems.length > 0 ? (
                          colItems.map((ticket) => (
                            <TicketCard key={ticket.id_incidencia} ticket={ticket} />
                          ))
                        ) : (
                          <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-ak-border text-center text-xs font-bold text-ak-text-subtle p-4">
                            Sin tickets en esta columna
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Paginación */}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-ak-border">
            <span className="text-xs text-ak-text-muted font-bold">
              Página {Math.floor(offset / 30) + 1}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-xl border border-ak-border bg-white px-4 py-2 text-xs font-bold text-ak-text hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - 30))}
              >
                <ChevronLeft size={14} />
                Anterior
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-xl border border-ak-border bg-white px-4 py-2 text-xs font-bold text-ak-text hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
                disabled={offset + 30 >= total}
                onClick={() => setOffset(offset + 30)}
              >
                Siguiente
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
