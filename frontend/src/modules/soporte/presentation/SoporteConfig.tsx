import { AccountSettings } from '@/modules/auth/presentation/AccountSettings';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';

export function SoporteConfig() {
  return (
    <PageShell>
      <PageHeader
        title="Configuración"
        description="Consulta tu perfil y administra la seguridad de tu cuenta de soporte."
      />
      <AccountSettings />
    </PageShell>
  );
}
