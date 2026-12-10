import { ChevronDown, Monitor, Database, Link as LinkIcon, Server } from 'lucide-react';
import { AccountSettings } from '@/modules/auth/presentation/AccountSettings';
import { Crd } from '@/shared/presentation/components/common/Crd';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';

interface ToolItem {
  name: string;
  logo?: string;
  area: string;
  detail: string;
  note?: string;
}

const uiTools: ToolItem[] = [
  { name: 'React', logo: 'react', area: 'Interfaz', detail: 'Componentes y pantallas' },
  { name: 'TypeScript', logo: 'typescript', area: 'Interfaz', detail: 'Tipos y contratos de datos' },
  { name: 'Vite', logo: 'vitejs', area: 'Interfaz', detail: 'Desarrollo y compilación' },
];

const apiTools: ToolItem[] = [
  { name: 'Tailwind CSS', logo: 'tailwindcss', area: 'Interfaz', detail: 'Estilos de la aplicación' },
  { name: 'Node.js & Express TS', logo: 'typescript', area: 'API', detail: 'Lógica del servidor' },
  { name: 'TypeScript REST', logo: 'typescript', area: 'API', detail: 'Validación y permisos de acceso' },
  { name: 'PostgreSQL', logo: 'postgresql', area: 'Datos', detail: 'Registros y relaciones' },
  {
    name: 'AWS EC2 (Docker y Caddy)',
    area: 'Despliegue',
    detail: 'Contenedores Docker detrás de Caddy con despliegue automatizado vía GitHub Actions y AWS SSM',
    note: 'Esta pantalla es informativa y no muestra estado de despliegue en vivo',
  },
];

const integrationTools: ToolItem[] = [
  {
    name: 'Gmail',
    logo: 'gmail',
    area: 'Integraciones',
    detail: 'Capacidad implementada para envío de correos de activación y avisos',
    note: 'Esta vista no valida credenciales ni el estado OAuth en tiempo real',
  },
  {
    name: 'Google Meet y Calendar',
    logo: 'google',
    area: 'Integraciones',
    detail: 'Capacidad implementada para eventos de agenda y enlaces de Meet en sesiones virtuales',
    note: 'Esta vista no valida credenciales ni el estado OAuth en tiempo real',
  },
];

export function AdminConfig() {
  return (
    <PageShell>
      <PageHeader
        title="Configuración"
        description="Administra tu cuenta y tus preferencias. Al final encontrarás información de solo lectura sobre el sistema."
      />

      <AccountSettings />

      {/* Información de solo lectura: no se configura desde aquí */}
      <details className="group">
        <summary className="asha-card flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">Información del sistema</h2>
            <p className="text-xs font-medium text-ink-2">Solo lectura. Resume con qué servicios funciona la plataforma; no hay nada que configurar aquí.</p>
          </div>
          <ChevronDown size={18} className="shrink-0 text-ink-3 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="mt-4 grid grid-cols-1 gap-6 xl:grid-cols-3">
          {([
            { title: 'Aplicación', icon: Monitor, tone: 'bg-violet-100 text-violet-600', items: uiTools },
            { title: 'Servidor y datos', icon: Database, tone: 'bg-teal-100 text-teal-700', items: apiTools },
            { title: 'Servicios externos', icon: LinkIcon, tone: 'bg-orange-100 text-orange-600', items: integrationTools },
          ] as const).map(group => (
            <div key={group.title} className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${group.tone}`}>
                  <group.icon size={16} />
                </div>
                <h3 className="font-display text-base font-semibold text-ink">{group.title}</h3>
              </div>
              <div className="space-y-3">
                {group.items.map(tool => (
                  <Crd key={tool.name} className="p-4 flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-2xl bg-surface-2 p-1.5 flex items-center justify-center shrink-0 border border-line">
                      {tool.logo ? (
                        <img src={`/technology/${tool.logo}.svg`} alt="" className="w-7 h-7 object-contain" />
                      ) : (
                        <Server size={20} className="text-ink-2" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-display text-sm font-semibold text-ink leading-tight">{tool.name}</h4>
                      <p className="text-xs text-ink-2 font-medium mt-0.5">{tool.detail}</p>
                      {tool.note && <span className="text-xs text-ink-3 font-medium block mt-0.5">{tool.note}</span>}
                    </div>
                  </Crd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </details>
    </PageShell>
  );
}
export default AdminConfig;
