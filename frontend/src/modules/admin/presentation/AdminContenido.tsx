import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { StateView } from '@/shared/presentation/components/common/StateView';

export function AdminContenido() {
  return (
    <PageShell>
      <PageHeader
        title="Catálogo de contenido"
        description="Gestión de cuentos, canciones y recursos educativos para Mundo ASHA."
      />

      <StateView
        variant="empty"
        title="El catálogo de contenido llegará en una próxima versión"
        description="Actualmente los recursos de Mundo ASHA se administran por versión de la plataforma. Cuando el catálogo editable esté disponible, podrás consultarlo y publicarlo desde aquí."
      />
    </PageShell>
  );
}

export default AdminContenido;
