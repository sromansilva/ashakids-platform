import type { IncidentState } from '@/shared/domain/types/IncidentState';
import { useEffect, useState } from 'react';
import { View } from '@/shared/domain/types/navigation';
import { IncidentForm } from '@/shared/presentation/components/common/IncidentForm';
import { IncidentsTable } from '@/shared/presentation/components/common/IncidentsTable';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { incidenciasService, Incidencia } from '@/modules/comunicacion/infrastructure/incidenciasService';
import { Inbox, Send, History } from 'lucide-react';
import { StateView } from '@/shared/presentation/components/common/StateView';

export function TerapeutaIncidencias({ go: _go }: { go: (v: View) => void }) {
  const [tab, setTab] = useState<'RECIBIDAS' | 'ENVIAR' | 'HISTORIAL'>('RECIBIDAS');
  const [recibidas, setRecibidas] = useState<Incidencia[]>([]);
  const [enviadas, setEnviadas] = useState<Incidencia[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);

  const loadRecibidas = (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError(false);
    incidenciasService
      .recibidasTerapeuta(signal)
      .then((res) => {
        if (!signal?.aborted) {
          setRecibidas(res?.items || []);
        }
      })
      .catch((err) => {
        if (!signal?.aborted) {
          console.warn('[TerapeutaIncidencias] Error cargando recibidas:', err);
          setLoadError(true);
        }
      })
      .finally(() => {
        if (!signal?.aborted) {
          setLoading(false);
        }
      });
  };

  const loadEnviadas = (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError(false);
    incidenciasService
      .misIncidencias(signal)
      .then((res) => {
        if (!signal?.aborted) {
          setEnviadas(res?.items || []);
        }
      })
      .catch((err) => {
        if (!signal?.aborted) {
          console.warn('[TerapeutaIncidencias] Error cargando enviadas:', err);
          setLoadError(true);
        }
      })
      .finally(() => {
        if (!signal?.aborted) {
          setLoading(false);
        }
      });
  };

  useEffect(() => {
    setDetailOpen(false);
    const controller = new AbortController();
    if (tab === 'RECIBIDAS') {
      loadRecibidas(controller.signal);
    } else if (tab === 'HISTORIAL') {
      loadEnviadas(controller.signal);
    }
    return () => {
      controller.abort();
    };
  }, [tab]);

  const handleStatusChange = async (id: number, newStatus: IncidentState) => {
    await incidenciasService.cambiarEstado(id, newStatus);
    setRecibidas((prev) =>
      prev.map((item) => (item.id_incidencia === id ? { ...item, estado: newStatus } : item))
    );
  };

  const tabSwitcher = (
    <div className="flex flex-wrap items-center gap-1.5 bg-surface p-1.5 rounded-2xl border-2 border-line">
      <button
        type="button"
        onClick={() => setTab('RECIBIDAS')}
        aria-pressed={tab === 'RECIBIDAS'}
        className={`flex min-h-11 items-center gap-2 px-4 py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer ${
          tab === 'RECIBIDAS'
            ? 'bg-violet-600 text-white asha-press asha-press-violet'
            : 'text-ink-2 hover:bg-violet-50 hover:text-violet-700'
        }`}
      >
        <Inbox size={14} /> Incidencias recibidas {recibidas.length > 0 ? `(${recibidas.length})` : ''}
      </button>
      <button
        type="button"
        onClick={() => setTab('ENVIAR')}
        aria-pressed={tab === 'ENVIAR'}
        className={`flex min-h-11 items-center gap-2 px-4 py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer ${
          tab === 'ENVIAR'
            ? 'bg-violet-600 text-white asha-press asha-press-violet'
            : 'text-ink-2 hover:bg-violet-50 hover:text-violet-700'
        }`}
      >
        <Send size={14} /> Reportar un problema
      </button>
      <button
        type="button"
        onClick={() => setTab('HISTORIAL')}
        aria-pressed={tab === 'HISTORIAL'}
        className={`flex min-h-11 items-center gap-2 px-4 py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer ${
          tab === 'HISTORIAL'
            ? 'bg-violet-600 text-white asha-press asha-press-violet'
            : 'text-ink-2 hover:bg-violet-50 hover:text-violet-700'
        }`}
      >
        <History size={14} /> Mis incidencias {enviadas.length > 0 ? `(${enviadas.length})` : ''}
      </button>
    </div>
  );

  return (
    <PageShell>
      <div className={detailOpen ? 'hidden xl:block' : undefined}>
        <PageHeader
          eyebrow="Consultas y reportes"
          title="Incidencias"
          description={
            tab === 'ENVIAR'
              ? 'Tus reportes de funcionamiento o permisos serán asignados automáticamente a Soporte Técnico o Administración.'
              : 'Atiende consultas terapéuticas asignadas por familias o reporta solicitudes al sistema.'
          }
          actions={tabSwitcher}
        />
      </div>

      {tab === 'RECIBIDAS' && (
        <div className="min-w-0">
          {loadError ? (
            <StateView
              variant="error"
              message="No pudimos cargar las incidencias recibidas. Intenta nuevamente."
              onRetry={() => loadRecibidas()}
            />
          ) : (
            <IncidentsTable
              items={recibidas}
              loading={loading}
              onRefresh={loadRecibidas}
              canUpdateStatus={true}
              onStatusChange={handleStatusChange}
              isReceivedView={true}
              emptyMessage="No tienes incidencias asignadas pendientes."
              onDetailOpenChange={setDetailOpen}
            />
          )}
        </div>
      )}

      {tab === 'ENVIAR' && (
        <IncidentForm
          role="TERAPEUTA"
          hideHeader
          onSuccess={() => {
            loadEnviadas();
          }}
        />
      )}

      {tab === 'HISTORIAL' && (
        <div className="min-w-0">
          {loadError ? (
            <StateView
              variant="error"
              message="No pudimos cargar tus incidencias. Intenta nuevamente."
              onRetry={() => loadEnviadas()}
            />
          ) : (
            <IncidentsTable
              items={enviadas}
              loading={loading}
              onRefresh={loadEnviadas}
              canUpdateStatus={false}
              isReceivedView={false}
              emptyMessage="No has enviado ninguna incidencia todavía."
              onDetailOpenChange={setDetailOpen}
            />
          )}
        </div>
      )}
    </PageShell>
  );
}
