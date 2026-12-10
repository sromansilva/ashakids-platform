import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  RotateCw,
  Search,
} from 'lucide-react';
import { View } from '@/shared/domain/types/navigation';
import { incidenciasService, Incidencia } from '@/modules/comunicacion/infrastructure/incidenciasService';
import { IncidentForm } from '@/shared/presentation/components/common/IncidentForm';
import { IncidentDateRangeFilter } from '@/shared/presentation/components/common/IncidentDateRangeFilter';
import { AdminOperacionTable } from './AdminOperacionTable';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { StateView } from '@/shared/presentation/components/common/StateView';
import { AdminOperacionHistory, AdminOperacionHint, AdminOperacionMetrics, AdminOperacionTabs, type AdminOperacionTab } from './AdminOperacionSections';

type FilterEstado = 'TODAS' | 'RECIBIDA' | 'EN ATENCIÓN' | 'RESUELTA';
type FilterRol = 'TODOS' | 'PADRE' | 'TERAPEUTA' | 'ADMIN' | 'SOPORTE_TECNICO';

export function AdminOperacion({ go: _go }: { go: (v: View) => void }) {
  const [adminTab, setAdminTab] = useState<AdminOperacionTab>('RECIBIDAS');
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [enviadas, setEnviadas] = useState<Incidencia[]>([]);
  const [loadingEnviadas, setLoadingEnviadas] = useState(false);
  const [errorEnviadas, setErrorEnviadas] = useState(false);

  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [loadMoreError, setLoadMoreError] = useState('');
  const [actionError, setActionError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [saving, setSaving] = useState<number | null>(null);
  const [filterEstado, setFilterEstado] = useState<FilterEstado>('TODAS');
  const [filterRol, setFilterRol] = useState<FilterRol>('TODOS');
  const [filterArea, setFilterArea] = useState('TODAS');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const normalizeItem = (it: any, fallbackIndex: number) => ({
    ...it,
    codigo:
      (it as { codigo?: string; ticket?: string }).ticket ||
      (it as { codigo?: string }).codigo ||
      `INC-${String(fallbackIndex).padStart(5, '0')}`,
    titulo: it.titulo || it.tipo,
    tipo: it.tipo || 'Funcionalidad',
    estado: it.estado,
  });

  // Cargar incidencias recibidas por administración
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadingMore(false);
    setError('');
    setLoadMoreError('');
    setSelected(null);
    setActionError('');

    incidenciasService
      .listar(0, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setTotal(typeof result.total === 'number' ? result.total : null);
          if (Array.isArray(result.items)) {
            const seen = new Set<number>();
            const normalized: any[] = [];
            result.items.forEach((it, idx) => {
              if (!seen.has(it.id_incidencia)) {
                seen.add(it.id_incidencia);
                normalized.push(normalizeItem(it, idx + 1));
              }
            });
            setItems(normalized);
          } else {
            setItems([]);
          }
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          console.warn('[AdminOperacion] Error al cargar incidencias:', cause);
          setItems([]);
          setTotal(null);
          setError('No se pudieron cargar las incidencias.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reload]);

  const handleLoadMore = async () => {
    if (loading || loadingMore) return;
    if (total !== null && items.length >= total) return;

    const offset = items.length;
    setLoadingMore(true);
    setLoadMoreError('');
    try {
      const result = await incidenciasService.listar(offset);
      if (typeof result.total === 'number') {
        setTotal(result.total);
      }
      if (Array.isArray(result.items) && result.items.length > 0) {
        setItems((current) => {
          const seen = new Set(current.map((item) => item.id_incidencia));
          const next = [...current];
          result.items.forEach((it, idx) => {
            if (!seen.has(it.id_incidencia)) {
              seen.add(it.id_incidencia);
              next.push(normalizeItem(it, offset + idx + 1));
            }
          });
          return next;
        });
      }
    } catch (cause) {
      console.warn('[AdminOperacion] Error al cargar más incidencias:', cause);
      setLoadMoreError(
        cause instanceof Error ? cause.message : 'No se pudieron cargar más incidencias.'
      );
    } finally {
      setLoadingMore(false);
    }
  };

  // Cargar solicitudes que admin envió a Soporte Técnico
  const enviadasRequestIdRef = useRef(0);
  const isMountedRef = useRef(true);
  const activeTabRef = useRef(adminTab);
  activeTabRef.current = adminTab;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      enviadasRequestIdRef.current += 1;
    };
  }, []);

  const loadEnviadas = () => {
    const requestId = ++enviadasRequestIdRef.current;
    setLoadingEnviadas(true);
    setErrorEnviadas(false);
    incidenciasService
      .misIncidencias()
      .then((res) => {
        if (!isMountedRef.current || activeTabRef.current !== 'HISTORIAL' || requestId !== enviadasRequestIdRef.current) {
          return;
        }
        setEnviadas(res.items || []);
      })
      .catch((err) => {
        if (!isMountedRef.current || activeTabRef.current !== 'HISTORIAL' || requestId !== enviadasRequestIdRef.current) {
          return;
        }
        console.warn('[AdminOperacion] Error cargando enviadas:', err);
        setEnviadas([]);
        setErrorEnviadas(true);
      })
      .finally(() => {
        if (!isMountedRef.current || requestId !== enviadasRequestIdRef.current) {
          return;
        }
        setLoadingEnviadas(false);
      });
  };

  useEffect(() => {
    if (adminTab === 'HISTORIAL') {
      loadEnviadas();
    } else {
      enviadasRequestIdRef.current += 1;
      setLoadingEnviadas(false);
    }
  }, [adminTab]);

  const update = async (id: number, estado: 'EN ATENCIÓN' | 'RESUELTA') => {
    setSaving(id);
    setActionError('');
    try {
      await incidenciasService.estado(id, estado);
      setItems((current) =>
        current.map((item) =>
          item.id_incidencia === id ? { ...item, estado } : item
        )
      );
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'No se pudo guardar el estado.');
    } finally {
      setSaving(null);
    }
  };

  const handleRedirigir = async (
    id: number,
    nuevaArea: 'ADMINISTRACION' | 'SOPORTE_TECNICO' | 'TERAPEUTA',
    idTerapeuta?: number | null
  ) => {
    setSaving(id);
    setActionError('');
    try {
      const updated = await incidenciasService.redirigir(id, {
        area_destino: nuevaArea,
        id_terapeuta: idTerapeuta,
      });
      setItems((current) =>
        current.map((item) =>
          item.id_incidencia === id
            ? {
                ...item,
                area_destino: nuevaArea,
                responsable: updated.responsable,
                id_terapeuta: updated.id_terapeuta,
                terapeuta_nombre: updated.terapeuta_nombre,
              }
            : item
        )
      );
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'No se pudo redirigir la incidencia.');
      throw cause;
    } finally {
      setSaving(null);
    }
  };

  const handleRevocar = async (id: number) => {
    setSaving(id);
    setActionError('');
    try {
      await incidenciasService.revocar(id);
      setItems((current) =>
        current.map((item) =>
          item.id_incidencia === id ? { ...item, estado: 'EN ATENCIÓN' } : item
        )
      );
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'No se pudo revocar la incidencia.');
      throw cause;
    } finally {
      setSaving(null);
    }
  };

  // KPI counts
  // Recibidas: exclusivamente las dirigidas al área de administración
  const countRecibidas = items.filter(
    (i) => i.area_destino === 'ADMINISTRACION' && ['ABIERTA', 'NUEVA', 'RECIBIDA'].includes(i.estado)
  ).length;
  const countEnRevision = items.filter((i) =>
    ['EN_REVISION', 'LEIDA', 'LEÍDA', 'EN PROCESO', 'EN_PROCESO', 'EN ATENCIÓN', 'EN ATENCION'].includes(i.estado)
  ).length;
  const countResueltas = items.filter((i) =>
    ['RESUELTA', 'SOLUCIONADA', 'ATENDIDA'].includes(i.estado)
  ).length;

  const kpiReady = !loading && !error;

  const filteredItems = items.filter((i) => {
    if (filterEstado === 'RECIBIDA') {
      // Únicamente incidencias reportadas al área de administración
      if (i.area_destino !== 'ADMINISTRACION') return false;
      if (!['ABIERTA', 'NUEVA', 'RECIBIDA'].includes(i.estado)) return false;
    }
    if (filterEstado === 'EN ATENCIÓN') {
      if (!['EN_REVISION', 'LEIDA', 'LEÍDA', 'EN PROCESO', 'EN_PROCESO', 'EN ATENCIÓN', 'EN ATENCION'].includes(i.estado)) return false;
    }
    if (filterEstado === 'RESUELTA') {
      if (!['RESUELTA', 'SOLUCIONADA', 'ATENDIDA'].includes(i.estado)) return false;
    }
    if (filterArea !== 'TODAS' && i.area_destino !== filterArea) return false;
    if (filterRol !== 'TODOS' && i.rol !== filterRol) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const match =
        (i.titulo && i.titulo.toLowerCase().includes(q)) ||
        (i.codigo && i.codigo.toLowerCase().includes(q)) ||
        (i.ticket && i.ticket.toLowerCase().includes(q)) ||
        (i.descripcion && i.descripcion.toLowerCase().includes(q)) ||
        (i.usuario && i.usuario.toLowerCase().includes(q));
      if (!match) return false;
    }
    if (startDate) {
      const start = new Date(`${startDate}T00:00:00`);
      const itemDate = new Date(i.fecha_creacion);
      if (!isNaN(itemDate.getTime()) && itemDate < start) return false;
    }
    if (endDate) {
      const end = new Date(`${endDate}T23:59:59.999`);
      const itemDate = new Date(i.fecha_creacion);
      if (!isNaN(itemDate.getTime()) && itemDate > end) return false;
    }
    return true;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    const timeA = a.fecha_creacion ? new Date(a.fecha_creacion).getTime() : 0;
    const timeB = b.fecha_creacion ? new Date(b.fecha_creacion).getTime() : 0;
    return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
  });

  return (
    <PageShell>
      <PageHeader
        eyebrow="Administración"
        title="Incidencias y soporte"
        description="Atiende las incidencias que envían familias y terapeutas, y reporta problemas técnicos al equipo de Soporte Técnico. No es la agenda de citas ni de sesiones."
        actions={
          <Btn
            variant="primary"
            size="md"
            onClick={() => setReload((v) => v + 1)}
            disabled={loading || loadingMore || saving !== null}
          >
            <RotateCw size={16} className={loading ? 'animate-spin' : ''} />
            Actualizar
          </Btn>
        }
      />

      <AdminOperacionTabs adminTab={adminTab} setAdminTab={setAdminTab} total={total} items={items} enviadas={enviadas} />

      {/* Pestaña 1: BANDEJA DE RECIBIDAS (Gestión de administración) */}
      {adminTab === 'RECIBIDAS' && (
        <>
          <AdminOperacionMetrics kpiReady={kpiReady} countRecibidas={countRecibidas} countEnRevision={countEnRevision} countResueltas={countResueltas} />

          {/* Filters and Search Bar */}
          <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
            {/* Status Filter Pills */}
            <div className="grid w-full grid-cols-2 sm:flex sm:w-fit rounded-2xl border-2 border-line bg-white p-1 gap-1 shrink-0">
              {(
                [
                  { key: 'TODAS', label: 'Todas' },
                  { key: 'RECIBIDA', label: 'Recibidas' },
                  { key: 'EN ATENCIÓN', label: 'En atención' },
                  { key: 'RESUELTA', label: 'Resueltas' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  aria-pressed={filterEstado === tab.key}
                  onClick={() => setFilterEstado(tab.key)}
                  className={`w-full min-h-11 min-w-0 sm:w-auto text-center px-2 sm:px-4 py-2 rounded-xl text-xs sm:text-sm leading-tight font-extrabold transition-all cursor-pointer ${
                    filterEstado === tab.key
                      ? 'bg-violet-600 text-white asha-press asha-press-violet'
                      : 'text-ink-2 hover:bg-violet-50 hover:text-violet-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 flex-1 xl:justify-end">
              {/* Search box */}
              <div className="flex-1 min-w-[180px] min-h-11 flex items-center gap-2 bg-white border-2 border-line rounded-2xl px-3.5 py-2 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-100">
                <Search size={16} className="text-ink-4 shrink-0" />
                <input
                  aria-label="Buscar incidencia"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar incidencia..."
                  className="flex-1 min-w-0 bg-transparent text-sm font-medium text-ink placeholder:text-ink-4 outline-none"
                />
              </div>

              {/* Dynamic Date Range Filter beside search */}
              <IncidentDateRangeFilter
                startDate={startDate}
                endDate={endDate}
                onChange={(s, e) => {
                  setStartDate(s);
                  setEndDate(e);
                }}
              />

              {/* Area select */}
              <select
                aria-label="Filtrar por área"
                value={filterArea}
                onChange={(e) => setFilterArea(e.target.value)}
                className="min-h-11 rounded-2xl border-2 border-line bg-white px-3.5 py-2 text-sm font-bold text-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-100 focus-visible:border-violet-500"
              >
                <option value="TODAS">Todas las áreas</option>
                <option value="ADMINISTRACION">Administración</option>
                <option value="SOPORTE_TECNICO">Soporte técnico</option>
                <option value="TERAPEUTA">Terapeuta</option>
              </select>
              {/* Role select */}
              <div className="relative shrink-0 w-full sm:w-auto">
                <select
                  aria-label="Filtrar por rol"
                  value={filterRol}
                  onChange={(e) => setFilterRol(e.target.value as FilterRol)}
                  className="w-full min-h-11 appearance-none bg-white border-2 border-line rounded-2xl px-3.5 py-2 pr-9 text-sm font-bold text-ink cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-violet-100 focus-visible:border-violet-500"
                >
                  <option value="TODOS">Todos los roles</option>
                  <option value="PADRE">Familia</option>
                  <option value="TERAPEUTA">Terapeuta</option>
                  <option value="ADMIN">Administración</option>
                  <option value="SOPORTE_TECNICO">Soporte técnico</option>
                </select>
                <ChevronDown size={16} className="absolute right-3 top-3.5 text-ink-4 pointer-events-none" />
              </div>
            </div>
          </div>

          {error ? (
            <StateView variant="error" message="No pudimos cargar las incidencias. Intenta nuevamente." onRetry={() => setReload((v) => v + 1)} />
          ) : loading && items.length === 0 ? (
            <StateView variant="loading" text="Cargando incidencias…" />
          ) : (
            <>
              <AdminOperacionTable
                items={sortedItems}
                allItems={items}
                selected={selected}
                setSelected={setSelected}
                onUpdateEstado={update}
                onRedirigir={handleRedirigir}
                onRevocar={handleRevocar}
                saving={saving}
                actionError={actionError}
                sortOrder={sortOrder}
                onToggleSort={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
              />

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-1">
                <p className="text-xs font-bold text-ink-2" aria-live="polite">
                  {total !== null
                    ? `Mostrando ${items.length} de ${total} incidencias`
                    : `Mostrando ${items.length} incidencias`}
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  {loadMoreError && (
                    <span role="alert" className="text-xs font-bold text-danger-ink">
                      {loadMoreError}
                    </span>
                  )}
                  {(total === null || items.length < total) && (
                    <Btn
                      variant="secondary"
                      size="md"
                      onClick={handleLoadMore}
                      disabled={loading || loadingMore}
                    >
                      {loadingMore
                        ? 'Cargando…'
                        : loadMoreError
                        ? 'Reintentar'
                        : 'Cargar más'}
                    </Btn>
                  )}
                </div>
              </div>
            </>
          )}

          <AdminOperacionHint />
        </>
      )}

      {/* Pestaña 2: ENVIAR A SOPORTE TÉCNICO */}
      {adminTab === 'ENVIAR' && (
        <div className="space-y-6">
          <IncidentForm
            role="ADMIN"
            submitButtonText="Enviar a soporte técnico"
            title="Reportar un problema a Soporte Técnico"
            subtitle="Cuéntanos qué falla en la plataforma, por ejemplo algo que no se guarda o una pantalla que no carga."
            onSuccess={() => {
              loadEnviadas();
            }}
          />
        </div>
      )}

      <AdminOperacionHistory adminTab={adminTab} enviadas={enviadas} errorEnviadas={errorEnviadas} loadingEnviadas={loadingEnviadas} loadEnviadas={loadEnviadas} />
    </PageShell>
  );
}
