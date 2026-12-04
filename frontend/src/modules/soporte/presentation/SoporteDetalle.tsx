import { Link, useParams } from 'react-router-dom';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { SoporteDetallePanel } from './SoporteDetallePanel';

export function SoporteDetalle() {
  const { id } = useParams();

  return (
    <PageShell>
      <PageHeader
        eyebrow="Soporte técnico"
        title="Detalle de incidencia"
        actions={
          <Link
            to="/soporte/incidencias"
            className="inline-flex min-h-11 items-center rounded-2xl border-2 border-line bg-surface px-4 py-2 text-sm font-bold text-violet-600 hover:bg-violet-50 hover:text-violet-700"
          >
            ← Volver a incidencias
          </Link>
        }
      />
      <SoporteDetallePanel id={Number(id)} standalone />
    </PageShell>
  );
}
