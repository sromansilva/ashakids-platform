import { useEffect, useState } from "react";
import { FilePlus2, FileText, Layers, Pencil, RefreshCw, Search, ShieldCheck, Trash2, Users } from "lucide-react";
import { adminService, type AuditoriaItem } from "@/modules/admin/infrastructure/adminService";
import { ApiError } from "@/core/api/client";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { PageHeader } from "@/shared/presentation/components/common/PageHeader";
import { PageShell } from "@/shared/presentation/components/common/PageShell";
import { SplitView } from "@/shared/presentation/components/common/SplitView";
import { StateView } from "@/shared/presentation/components/common/StateView";
import { auditCategory, auditDay, filterAudit, getAuditActionLabel, groupAudit, type AuditCategory } from './auditView';

const categories: { value: AuditCategory; label: string; icon: typeof Users }[] = [
  { value: 'all', label: 'Todos', icon: Layers },
  { value: 'users', label: 'Usuarios', icon: Users },
  { value: 'patients', label: 'Pacientes', icon: FileText },
  { value: 'other', label: 'Otros módulos', icon: ShieldCheck },
];

const moduleLabels = { users: 'Usuarios', patients: 'Pacientes', other: 'Otros módulos' };
const actions: Record<string, typeof FilePlus2> = {
  CREAR_PADRE: FilePlus2,
  CREAR_TERAP: FilePlus2,
  CREAR_SOP: FilePlus2,
  ACTIVAR: Pencil,
  DESACTIVAR: Pencil,
  ELIMINAR: Trash2,
  CAMBIAR_ROL: Pencil,
  UPDATE: Pencil,
  REENVIAR_ACT: Pencil,
  APROBAR: Pencil,
  RECHAZAR: Trash2,
  VERIF_DNI: Pencil,
  INSERT: FilePlus2,
  DELETE: Trash2,
};

const isCreacion = (acc: string) => ['CREAR_PADRE', 'CREAR_TERAP', 'CREAR_SOP', 'INSERT'].includes(acc);
const isModificacion = (acc: string) => ['ACTIVAR', 'DESACTIVAR', 'CAMBIAR_ROL', 'UPDATE', 'REENVIAR_ACT', 'APROBAR', 'VERIF_DNI'].includes(acc);
const isEliminacion = (acc: string) => ['ELIMINAR', 'RECHAZAR', 'DELETE'].includes(acc);

function dayTitle(day: string) {
  const today = auditDay(new Date().toISOString());
  const yesterday = auditDay(new Date(Date.now() - 86400000).toISOString());
  const date = new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${day}T12:00:00-05:00`));
  return `${day === today ? 'Hoy, ' : day === yesterday ? 'Ayer, ' : ''}${date}`;
}

function formatAuditValue(value: string | boolean | null): string {
  if (value === null) return 'Sin dato';
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  return value;
}

export function AdminAuditoria() {
  const [items, setItems] = useState<AuditoriaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');
  const [revision, setRevision] = useState(0);
  const [category, setCategory] = useState<AuditCategory>('all');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setLoadMoreError('');
    adminService.getAuditoria({ limit: 100 }).then(result => {
      if (active) {
        setItems(result.items);
        setTotal(result.total);
        setHasMore(result.hasMore);
      }
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof ApiError && cause.status === 403
        ? 'No tienes permiso para consultar estos registros.' : 'No se pudo cargar el registro. Intenta nuevamente.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [revision]);

  const handleLoadMore = async () => {
    const lastItem = items[items.length - 1];
    if (loading || loadingMore || !hasMore || !lastItem) return;
    setLoadingMore(true);
    setLoadMoreError('');
    try {
      const result = await adminService.getAuditoria({
        limit: 100,
        cursor_fecha: lastItem.fecha_evento,
        cursor_id: lastItem.id_auditoria,
      });
      const seen = new Set(items.map(i => i.id_auditoria));
      const next = result.items.filter(i => !seen.has(i.id_auditoria));
      if (next.length === 0) {
        setHasMore(false);
        setTotal(result.total);
        return;
      }
      setItems(prev => [...prev, ...next]);
      setTotal(result.total);
      setHasMore(result.hasMore);
    } catch (cause: unknown) {
      setLoadMoreError(
        cause instanceof ApiError && cause.status === 403
          ? 'No tienes permiso para consultar estos registros.'
          : 'No se pudieron cargar más eventos. Intenta nuevamente.'
      );
    } finally {
      setLoadingMore(false);
    }
  };

  const invalidRange = !!from && !!to && from > to;
  const filtered = invalidRange ? [] : filterAudit(items, category, search, from, to);
  const groups = groupAudit(filtered);
  const selectedEvent = filtered.find(item => item.id_auditoria === selectedId) ?? null;

  useEffect(() => {
    if (loading || selectedId === null) return;
    if (!filtered.some(item => item.id_auditoria === selectedId)) {
      setSelectedId(null);
    }
  }, [filtered, loading, selectedId]);

  const reset = () => { setCategory('all'); setSearch(''); setFrom(''); setTo(''); };

  const stats = [
    { label: 'Total de eventos', shortLabel: 'Eventos', value: total, icon: FileText, tone: 'violet' as const, iconClass: 'bg-violet-100 text-violet-600', valClass: 'text-violet-800', note: 'En el sistema' },
    { label: 'Creaciones', shortLabel: 'Creados', value: filtered.filter(i => isCreacion(i.accion)).length, icon: FilePlus2, tone: 'teal' as const, iconClass: 'bg-teal-100 text-teal-700', valClass: 'text-teal-800', note: 'En el subconjunto filtrado' },
    { label: 'Actualizaciones', shortLabel: 'Cambios', value: filtered.filter(i => isModificacion(i.accion)).length, icon: Pencil, tone: 'orange' as const, iconClass: 'bg-orange-100 text-orange-600', valClass: 'text-orange-800', note: 'En el subconjunto filtrado' },
    { label: 'Eliminaciones', shortLabel: 'Bajas', value: filtered.filter(i => isEliminacion(i.accion)).length, icon: Trash2, tone: 'plain' as const, iconClass: 'bg-danger-soft text-danger-ink', valClass: 'text-ink', note: 'En el subconjunto filtrado' },
  ];

  return (
    <PageShell>
      <PageHeader
        title="Auditoría y seguridad"
        description="Consulta quién realizó cada operación y cuándo."
        actions={
          <Btn
            type="button"
            variant="primary"
            disabled={loading || loadingMore}
            onClick={() => setRevision(v => v + 1)}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Actualizar eventos
          </Btn>
        }
      />

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map(s => (
          <Crd
            key={s.label}
            tone={s.tone}
            role="group"
            aria-label={`${s.label}: ${loading || error ? 'sin datos' : s.value}. ${s.note}`}
            className="p-3.5 sm:p-4 flex items-center gap-3.5"
          >
            <div className={`w-10 h-10 rounded-2xl ${s.iconClass} flex items-center justify-center shrink-0`}>
              <s.icon size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-ink-2 truncate">
                <span className="sm:hidden">{s.shortLabel}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </p>
              <p className={`font-display text-2xl font-semibold leading-tight tabular-nums ${s.valClass}`}>
                {loading || error ? '—' : s.value}
              </p>
              <p className="hidden sm:block text-xs text-ink-3 font-medium truncate">{s.note}</p>
            </div>
          </Crd>
        ))}
      </div>

      {/* Filters and Search Bar */}
      <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-3">
        <div className="inline-flex flex-wrap rounded-2xl border-2 border-line bg-surface p-1 gap-1 shrink-0">
          {categories.map(option => {
            const count = loading || error ? 0 : option.value === 'all' ? items.length : items.filter(item => auditCategory(item.nombre_tabla) === option.value).length;
            const active = category === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setCategory(option.value)}
                className={`inline-flex items-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white asha-press asha-press-violet'
                    : 'text-ink-2 hover:bg-violet-50 hover:text-violet-700'
                }`}
              >
                <option.icon size={15} />
                <span>{option.label}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${active ? 'bg-white/20 text-white' : 'bg-surface-2 border border-line text-ink-2'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="flex-1 flex items-center gap-2.5 bg-surface border-2 border-line rounded-2xl px-3.5 min-h-11 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100 transition-all">
            <Search size={17} className="text-ink-4 shrink-0" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Buscar eventos por actor, registro o acción"
              placeholder="Buscar actor, registro o acción..."
              className="flex-1 min-w-0 bg-transparent text-sm font-medium text-ink placeholder:text-ink-4 outline-none py-2"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 bg-surface border-2 border-line rounded-2xl px-3 min-h-11 text-xs font-bold text-ink-2 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100">
              <span>Desde</span>
              <input
                type="date"
                aria-label="Fecha desde"
                value={from}
                onChange={e => setFrom(e.target.value)}
                className="bg-transparent text-xs font-bold text-ink outline-none cursor-pointer"
              />
            </div>
            <div className="flex items-center gap-2 bg-surface border-2 border-line rounded-2xl px-3 min-h-11 text-xs font-bold text-ink-2 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100">
              <span>Hasta</span>
              <input
                type="date"
                aria-label="Fecha hasta"
                value={to}
                onChange={e => setTo(e.target.value)}
                className="bg-transparent text-xs font-bold text-ink outline-none cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs font-medium text-ink-3">
        Los filtros locales (categorías, búsqueda y fechas) se aplican únicamente sobre el subconjunto de {loading || error ? 'eventos cargados' : `${items.length} eventos cargados`}.
      </p>

      {invalidRange && (
        <p className="p-4 rounded-2xl bg-danger-soft text-danger-ink text-sm font-bold border border-danger/30" role="alert">
          La fecha inicial debe ser anterior o igual a la fecha final.
        </p>
      )}

      {loading ? (
        <StateView variant="loading" text="Cargando eventos…" />
      ) : error ? (
        <StateView
          variant="error"
          message={error}
          onRetry={() => setRevision(v => v + 1)}
        />
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-bold text-ink-2" role="status">
            {filtered.length} {filtered.length === 1 ? 'evento visible' : 'eventos visibles'} de {items.length} {items.length === 1 ? 'cargado' : 'cargados'}
            {hasMore ? ` · ${total} en total en el sistema (usa «Cargar más» para ver anteriores).` : ` · ${total} en total en el sistema.`}
          </p>

          {!groups.length ? (
            <StateView
              variant={items.length ? 'no-results' : 'empty'}
              title={items.length ? 'No hay eventos con estos filtros' : 'Todavía no hay operaciones registradas'}
              description={items.length ? 'Prueba ajustando el tipo, la búsqueda o el rango de fechas.' : 'Cuando se realicen acciones en la plataforma, aparecerán aquí.'}
              onClearFilters={items.length > 0 ? reset : undefined}
            />
          ) : (
            <SplitView
              detailLabel="Detalle del evento de auditoría"
              detailKey={selectedEvent?.id_auditoria ?? null}
              onCloseDetail={() => setSelectedId(null)}
              backLabel="Volver a auditoría"
              list={
                <div className="space-y-4">
                  {groups.map(([day, events]) => (
                    <section
                      className="asha-card p-4 sm:p-5"
                      key={day}
                      aria-label={dayTitle(day)}
                    >
                      <header className="flex items-center justify-between gap-4 mb-3 pb-2.5 border-b border-line">
                        <h2 className="font-display text-sm font-semibold text-ink">{dayTitle(day)}</h2>
                        <span className="text-xs font-bold text-ink-3">
                          {events.length} {events.length === 1 ? 'evento' : 'eventos'}
                        </span>
                      </header>

                      <ol className="divide-y divide-line">
                        {events.map(item => {
                          const Icon = actions[item.accion as keyof typeof actions] ?? FileText;
                          const module = auditCategory(item.nombre_tabla);
                          const isSelected = selectedId === item.id_auditoria;
                          return (
                            <li
                              key={item.id_auditoria}
                              className={`flex flex-wrap sm:flex-nowrap items-center gap-3 py-2.5 px-2.5 rounded-xl transition-colors ${isSelected ? 'bg-violet-50' : 'hover:bg-surface-2'}`}
                            >
                              <time className="w-16 text-xs font-mono font-bold text-ink-2 shrink-0">
                                {new Intl.DateTimeFormat('es-PE', {
                                  timeZone: 'America/Lima',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                }).format(new Date(item.fecha_evento))}
                              </time>

                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                isCreacion(item.accion)
                                  ? 'bg-teal-100 text-teal-700'
                                  : isEliminacion(item.accion)
                                  ? 'bg-danger-soft text-danger-ink'
                                  : 'bg-orange-100 text-orange-600'
                              }`}>
                                <Icon size={16} />
                              </div>

                              <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5">
                                <h3 className="text-sm font-extrabold text-ink truncate">
                                  {getAuditActionLabel(item.accion)}
                                </h3>
                                <span className="text-xs text-ink-2 font-medium truncate">
                                  {item.actor ?? 'Administrador Sistema'} · {item.nombre_tabla} #{item.nombre_entidad}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <Bdg color={module === 'patients' ? 'teal' : module === 'users' ? 'violet' : 'gray'}>
                                  {moduleLabels[module]}
                                </Bdg>
                                <button
                                  type="button"
                                  onClick={() => setSelectedId(isSelected ? null : item.id_auditoria)}
                                  className="min-h-11 px-2.5 rounded-xl text-xs font-bold text-violet-600 hover:bg-violet-100 cursor-pointer"
                                >
                                  Ver detalle
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    </section>
                  ))}
                </div>
              }
              detail={selectedEvent ? (
                <Crd className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
                    <div>
                      <p className="text-xs font-bold text-ink-3">Evento #{selectedEvent.id_auditoria}</p>
                      <h2 className="font-display text-lg font-semibold text-ink">{getAuditActionLabel(selectedEvent.accion)}</h2>
                    </div>
                    <Bdg color={auditCategory(selectedEvent.nombre_tabla) === 'patients' ? 'teal' : auditCategory(selectedEvent.nombre_tabla) === 'users' ? 'violet' : 'gray'}>
                      {moduleLabels[auditCategory(selectedEvent.nombre_tabla)]}
                    </Bdg>
                  </div>
                  <dl className="grid grid-cols-1 gap-3 text-sm">
                    <div className="rounded-2xl bg-surface-2 border border-line p-3">
                      <dt className="text-xs font-bold text-ink-3">ID Evento</dt>
                      <dd className="font-mono font-bold text-ink mt-0.5">#{selectedEvent.id_auditoria}</dd>
                    </div>
                    <div className="rounded-2xl bg-surface-2 border border-line p-3">
                      <dt className="text-xs font-bold text-ink-3">Actor</dt>
                      <dd className="font-bold text-ink mt-0.5">{selectedEvent.actor ?? 'Administrador Sistema'}</dd>
                    </div>
                    <div className="rounded-2xl bg-surface-2 border border-line p-3">
                      <dt className="text-xs font-bold text-ink-3">Tabla y registro</dt>
                      <dd className="font-bold text-ink mt-0.5">{selectedEvent.nombre_tabla} · Registro {selectedEvent.nombre_entidad}</dd>
                    </div>
                    <div className="rounded-2xl bg-surface-2 border border-line p-3">
                      <dt className="text-xs font-bold text-ink-3">Acción técnica</dt>
                      <dd className="font-mono font-bold text-ink mt-0.5">{selectedEvent.accion}</dd>
                    </div>
                    <div className="rounded-2xl bg-surface-2 border border-line p-3">
                      <dt className="text-xs font-bold text-ink-3">Fecha y hora</dt>
                      <dd className="font-bold text-ink mt-0.5">{new Date(selectedEvent.fecha_evento).toLocaleString('es-PE', { timeZone: 'America/Lima' })}</dd>
                    </div>
                    <div className="rounded-2xl bg-surface-2 border border-line p-3">
                      <dt className="text-xs font-bold text-ink-3">Cambios operativos</dt>
                      <dd className="mt-1.5">
                        {selectedEvent.cambios_seguros && selectedEvent.cambios_seguros.length > 0 ? (
                          <ul className="space-y-1.5">
                            {selectedEvent.cambios_seguros.map(cambio => (
                              <li key={cambio.campo} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-bold text-ink">{cambio.etiqueta}</span>
                                <span className="font-mono font-bold text-ink-2">
                                  {cambio.solo_campo_modificado
                                    ? 'Campo actualizado'
                                    : `${formatAuditValue(cambio.anterior)} → ${formatAuditValue(cambio.nuevo)}`}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs text-ink-3 font-medium">
                            Sin diferencias operativas registradas para este evento.
                          </p>
                        )}
                      </dd>
                    </div>
                  </dl>
                </Crd>
              ) : undefined}
            />
          )}

          {loadMoreError && (
            <p className="p-3 rounded-2xl bg-danger-soft text-danger-ink text-xs font-bold border border-danger/30" role="alert">
              {loadMoreError}
            </p>
          )}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Btn
                type="button"
                variant="secondary"
                disabled={loadingMore}
                onClick={handleLoadMore}
              >
                {loadingMore ? 'Cargando más…' : 'Cargar más'}
              </Btn>
            </div>
          )}
        </div>
      )}
    </PageShell>
  );
}
export default AdminAuditoria;
