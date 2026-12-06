import { useEffect, useState } from 'react';
import { View } from '@/shared/domain/types/navigation';
import { IncidentForm } from '@/shared/presentation/components/common/IncidentForm';
import { IncidentsTable } from '@/shared/presentation/components/common/IncidentsTable';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { StateView } from '@/shared/presentation/components/common/StateView';
import { incidenciasService, Incidencia } from '@/modules/comunicacion/infrastructure/incidenciasService';
import { Send, History } from 'lucide-react';

export function PadreIncidencias({ go: _go }: { go: (v: View) => void }) {
  const [tab, setTab] = useState<'ENVIAR' | 'HISTORIAL'>('ENVIAR');
  const [items, setItems] = useState<Incidencia[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadHistorial = () => {
    setLoading(true);
    setLoadError(false);
    incidenciasService
      .misIncidencias()
      .then((res) => {
        setItems(res.items || []);
      })
      .catch((err) => {
        console.warn('[PadreIncidencias] Error al cargar mis incidencias:', err);
        setItems([]);
        setLoadError(true);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (tab === 'HISTORIAL') {
      loadHistorial();
    }
  }, [tab]);

  const tabSwitcher = (
    <div className="flex flex-wrap items-center gap-1.5 bg-surface p-1.5 rounded-2xl border-2 border-line">
      <button
        type="button"
        aria-pressed={tab === 'ENVIAR'}
        onClick={() => setTab('ENVIAR')}
        className={`flex min-h-11 items-center gap-2 px-4 py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer ${
          tab === 'ENVIAR'
            ? 'bg-violet-600 text-white asha-press asha-press-violet'
            : 'text-ink-2 hover:bg-violet-50 hover:text-violet-600'
        }`}
      >
        <Send size={14} /> Reportar un problema
      </button>
      <button
        type="button"
        aria-pressed={tab === 'HISTORIAL'}
        onClick={() => setTab('HISTORIAL')}
        className={`flex min-h-11 items-center gap-2 px-4 py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer ${
          tab === 'HISTORIAL'
            ? 'bg-violet-600 text-white asha-press asha-press-violet'
            : 'text-ink-2 hover:bg-violet-50 hover:text-violet-600'
        }`}
      >
        <History size={14} /> Mis incidencias {items.length > 0 ? `(${items.length})` : ''}
      </button>
    </div>
  );

  return (
    <PageShell>
      <PageHeader
        eyebrow="Atención familiar"
        title="Reportar un problema"
        description={
          tab === 'ENVIAR'
            ? 'El sistema asignará automáticamente tu solicitud a Administración, Terapeuta o Soporte técnico según el tipo de problema.'
            : 'Consulta las solicitudes registradas con tu cuenta familiar y su estado de resolución en tiempo real.'
        }
        actions={tabSwitcher}
      />

      {tab === 'ENVIAR' ? (
        <IncidentForm
          role="PADRE"
          className="family-incident-form"
          hideHeader
          onSuccess={() => {
            loadHistorial();
          }}
        />
      ) : loadError ? (
        <StateView
          variant="error"
          message="No pudimos cargar tus incidencias. Intenta nuevamente."
          onRetry={loadHistorial}
        />
      ) : (
        <IncidentsTable
          items={items}
          loading={loading}
          onRefresh={loadHistorial}
          canUpdateStatus={false}
          isReceivedView={false}
          emptyMessage="No has enviado ninguna incidencia todavía."
        />
      )}
    </PageShell>
  );
}
