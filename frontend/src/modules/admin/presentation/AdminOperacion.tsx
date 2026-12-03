import { useEffect, useState } from 'react';
import {
  ChevronDown,
  RotateCw,
  Search,
  FileText,
  Clock,
  Info,
  CheckCircle2,
  Inbox,
  Send,
  History,
} from 'lucide-react';
import { View } from '@/shared/domain/types/navigation';
import { incidenciasService, Incidencia } from '@/modules/comunicacion/infrastructure/incidenciasService';
import { IncidentForm } from '@/shared/presentation/components/common/IncidentForm';
import { IncidentsTable } from '@/shared/presentation/components/common/IncidentsTable';
import { IncidentDateRangeFilter } from '@/shared/presentation/components/common/IncidentDateRangeFilter';
import { AdminOperacionTable } from './AdminOperacionTable';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { StateView } from '@/shared/presentation/components/common/StateView';

type FilterEstado = 'TODAS' | 'RECIBIDA' | 'EN ATENCIÓN' | 'RESUELTA';
type FilterRol = 'TODOS' | 'PADRE' | 'TERAPEUTA';

export function AdminOperacion({ go: _go }: { go: (v: View) => void }) {
  const [adminTab, setAdminTab] = useState<'RECIBIDAS' | 'ENVIAR' | 'HISTORIAL'>('RECIBIDAS');
  const [items, setItems] = useState<any[]>([]);
  const [enviadas, setEnviadas] = useState<Incidencia[]>([]);
  const [loadingEnviadas, setLoadingEnviadas] = useState(false);
  const [errorEnviadas, setErrorEnviadas] = useState(false);

  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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

  // Cargar incidencias recibidas por administración
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setSelected(null);
    setActionError('');

    incidenciasService
      .listar(0, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          if (Array.isArray(result.items)) {
            setItems(
              result.items.map((it, idx) => ({
                ...it,
                codigo: (it as { codigo?: string; ticket?: string }).ticket || (it as { codigo?: string }).codigo || `INC-${String(idx + 1).padStart(5, '0')}`,
                titulo: it.titulo || it.tipo,
                tipo: it.tipo || 'Funcionalidad',
                estado: it.estado,
              }))
            );
          } else {
            setItems([]);
          }
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          console.warn('[AdminOperacion] Error al cargar incidencias:', cause);
          setItems([]);
          setError('No se pudieron cargar las incidencias.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reload]);

  // Cargar solicitudes que admin envió a Soporte Técnico
  const loadEnviadas = () => {
    setLoadingEnviadas(true);
    setErrorEnviadas(false);
    incidenciasService
      .misIncidencias()
      .then((res) => {
        setEnviadas(res.items || []);
      })
      .catch((err) => {
        console.warn('[AdminOperacion] Error cargando enviadas:', err);
        setEnviadas([]);
        setErrorEnviadas(true);
      })
      .finally(() => setLoadingEnviadas(false));
  };

  useEffect(() => {
    if (adminTab === 'HISTORIAL') {
      loadEnviadas();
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
    if (filterRol === 'PADRE' && i.rol !== 'PADRE') return false;
    if (filterRol === 'TERAPEUTA' && i.rol !== 'TERAPEUTA') return false;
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
            disabled={loading || saving !== null}
          >
            <RotateCw size={16} className={loading ? 'animate-spin' : ''} />
            Actualizar
          </Btn>
        }
      />

      {/* Navegación de 3 Pestañas de Administración */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border-2 border-line w-fit max-w-full">
        <button
          type="button"
          onClick={() => setAdminTab('RECIBIDAS')}
          className={`flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            adminTab === 'RECIBIDAS'
              ? 'bg-violet-600 text-white asha-press asha-press-violet'
              : 'text-ink-2 hover:bg-violet-50'
          }`}
        >
          <Inbox size={15} /> Incidencias recibidas ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setAdminTab('ENVIAR')}
          className={`flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            adminTab === 'ENVIAR'
              ? 'bg-violet-600 text-white asha-press asha-press-violet'
              : 'text-ink-2 hover:bg-violet-50'
          }`}
        >
          <Send size={15} /> Reportar a Soporte Técnico
        </button>
        <button
          type="button"
          onClick={() => setAdminTab('HISTORIAL')}
          className={`flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            adminTab === 'HISTORIAL'
              ? 'bg-violet-600 text-white asha-press asha-press-violet'
              : 'text-ink-2 hover:bg-violet-50'
          }`}
        >
          <History size={15} /> Reportes que envié a Soporte {enviadas.length > 0 ? `(${enviadas.length})` : ''}
        </button>
      </div>

      {/* Pestaña 1: BANDEJA DE RECIBIDAS (Gestión de administración) */}
      {adminTab === 'RECIBIDAS' && (
        <>
          {/* KPI Cards Row */}
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Crd tone="violet" className="p-3.5 sm:p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-white/80 text-violet-600 flex items-center justify-center shrink-0">
                  <FileText size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink-2 truncate">Nuevas para Administración</p>
                  <p className="font-display text-2xl font-semibold text-violet-800 tabular-nums">{kpiReady ? countRecibidas : '—'}</p>
                </div>
              </Crd>

              <Crd tone="orange" className="p-3.5 sm:p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-white/80 text-orange-500 flex items-center justify-center shrink-0">
                  <Clock size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink-2 truncate">En atención (todas las áreas)</p>
                  <p className="font-display text-2xl font-semibold text-orange-800 tabular-nums">{kpiReady ? countEnRevision : '—'}</p>
                </div>
              </Crd>

              <Crd tone="teal" className="p-3.5 sm:p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-2xl bg-white/80 text-teal-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={20} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink-2 truncate">Resueltas (todas las áreas)</p>
                  <p className="font-display text-2xl font-semibold text-teal-800 tabular-nums">{kpiReady ? countResueltas : '—'}</p>
                </div>
              </Crd>
            </div>
            <p className="text-xs font-medium text-ink-3">Estas cifras cuentan las incidencias ya cargadas y no cambian con los filtros de abajo. «Nuevas para Administración» solo incluye las dirigidas a esta área; «En atención» y «Resueltas» incluyen todas las áreas.</p>
          </div>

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
          )}

          {/* Bottom informational callout */}
          <div className="px-4 py-3 rounded-2xl bg-violet-50 border border-violet-200 flex items-center gap-3 text-sm text-violet-700 font-bold">
            <Info size={18} className="shrink-0" />
            <span>Selecciona una incidencia para revisar el detalle y actualizar su estado.</span>
          </div>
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

      {/* Pestaña 3: HISTORIAL DE SOLICITUDES ENVIADAS POR ADMIN */}
      {adminTab === 'HISTORIAL' && (
        <div className="space-y-4">
          <Crd className="p-5">
            <h2 className="font-display text-base font-semibold text-ink">Reportes enviados a Soporte Técnico</h2>
            <p className="text-xs text-ink-2 font-medium mt-0.5">
              Historial de los problemas técnicos que Administración reportó al equipo de soporte.
            </p>
          </Crd>

          {errorEnviadas ? (
            <StateView variant="error" message="No se pudo cargar el historial. Intenta nuevamente." onRetry={loadEnviadas} />
          ) : (
            <IncidentsTable
              items={enviadas}
              loading={loadingEnviadas}
              onRefresh={loadEnviadas}
              canUpdateStatus={false}
              isReceivedView={false}
              emptyMessage="Aún no has enviado reportes a Soporte Técnico."
            />
          )}
        </div>
      )}
    </PageShell>
  );
}
