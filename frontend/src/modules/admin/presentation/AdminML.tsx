import { useCallback, useEffect, useState } from 'react';
import { Activity, AlertCircle, CheckCircle2, Cpu, Mic, PauseCircle, RotateCw, Settings, ShieldCheck } from 'lucide-react';
import type { View } from '@/shared/domain/types/navigation';
import { clinicaService, type MlServiceHealth } from '@/modules/clinica/infrastructure/clinicalService';
import { Bdg } from '@/shared/presentation/components/common/Bdg';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { Crd } from '@/shared/presentation/components/common/Crd';
import { PageHeader } from '@/shared/presentation/components/common/PageHeader';
import { PageShell } from '@/shared/presentation/components/common/PageShell';
import { StateView } from '@/shared/presentation/components/common/StateView';

type MlTab = 'USO_CLINICO' | 'ESTADO_SERVICIO';

export function AdminML({ go: _go }: { go: (view: View) => void }) {
  const [tab, setTab] = useState<MlTab>('USO_CLINICO');
  const [health, setHealth] = useState<MlServiceHealth | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshHealth = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setHealth(await clinicaService.mlHealth());
    } catch (cause) {
      setHealth(null);
      setError(cause instanceof Error ? cause.message : 'No se pudo consultar el estado del servicio.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'ESTADO_SERVICIO') void refreshHealth();
  }, [tab, refreshHealth]);

  const online = health?.status === 'online';

  return (
    <PageShell>
      <PageHeader
        title="Asistencia con inteligencia artificial"
        description="Consulta cómo se usa la inteligencia artificial en las sesiones y si el servicio está funcionando. Aquí solo se consulta: no se activa ni se configura nada."
        meta={
          <Bdg color="violet">
            <Activity size={13} /> Supervisado por el terapeuta
          </Bdg>
        }
        actions={
          tab === 'ESTADO_SERVICIO' ? (
            <Btn type="button" variant="outline" size="md" onClick={() => void refreshHealth()} disabled={isLoading}>
              <RotateCw size={14} className={isLoading ? 'animate-spin text-violet-600' : 'text-violet-600'} /> Actualizar estado
            </Btn>
          ) : (
            <Bdg color="gray">
              <Cpu size={13} /> Servicio interno de AshaKids
            </Bdg>
          )
        }
      />

      <div className="inline-flex w-fit flex-wrap gap-1.5 rounded-2xl border-2 border-line bg-white p-1.5">
        <button
          type="button"
          onClick={() => setTab('USO_CLINICO')}
          className={`flex min-h-11 items-center gap-2 rounded-xl px-5 py-2 text-sm font-extrabold transition cursor-pointer ${tab === 'USO_CLINICO' ? 'bg-violet-600 text-white asha-press asha-press-violet' : 'text-ink-2 hover:bg-violet-50'}`}
        >
          <ShieldCheck size={16} /> Uso clínico
        </button>
        <button
          type="button"
          onClick={() => setTab('ESTADO_SERVICIO')}
          className={`flex min-h-11 items-center gap-2 rounded-xl px-5 py-2 text-sm font-extrabold transition cursor-pointer ${tab === 'ESTADO_SERVICIO' ? 'bg-violet-600 text-white asha-press asha-press-violet' : 'text-ink-2 hover:bg-violet-50'}`}
        >
          <Settings size={16} /> Estado del servicio
        </button>
      </div>

      {tab === 'USO_CLINICO' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Crd className="p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-100 text-violet-600"><Mic size={20} /></div>
              <div><h2 className="font-display text-base font-semibold text-ink">Evaluación fonológica en sesión</h2><p className="text-xs text-ink-2">Transcripción tentativa con revisión humana obligatoria.</p></div>
            </div>
            <ol className="space-y-3 text-sm text-ink-2">
              <li><strong className="text-ink">1.</strong> El tutor debe tener consentimiento vigente para el uso de análisis de voz con IA.</li>
              <li><strong className="text-ink">2.</strong> El terapeuta inicia una sesión activa y elige el sonido que desea evaluar.</li>
              <li><strong className="text-ink">3.</strong> El micrófono de este dispositivo captura una muestra breve de 2 a 3 segundos.</li>
              <li><strong className="text-ink">4.</strong> El terapeuta corrige o descarta la transcripción antes de añadirla al reporte.</li>
            </ol>
          </Crd>
          <Crd tone="violet" className="p-6">
            <div className="mb-3 flex items-center gap-2 text-violet-600"><ShieldCheck size={19} /><h2 className="font-display text-base font-semibold text-ink">Controles de privacidad y alcance</h2></div>
            <ul className="space-y-2 text-sm text-ink-2">
              <li>Administración no recibe ni procesa archivos de voz.</li>
              <li>El audio se mantiene temporalmente y se elimina de memoria al completar, cancelar o expirar la captura.</li>
              <li>El sistema propone un texto a partir de la voz. Los indicadores de apoyo (similitud de texto, tipo de error e hipótesis) se calculan desde ese texto, no tienen validación clínica, solo los ve el equipo clínico y el terapeuta debe confirmarlos; no diagnostican.</li>
              <li>El pronóstico de tratamiento está desactivado a propósito. Se activará cuando el equipo apruebe un modelo, y aun entonces solo orientará un plan si el terapeuta lo decide.</li>
            </ul>
            <p className="mt-4 border-t border-violet-200 pt-3 text-xs font-semibold text-ink-2">
              Para evaluar una muestra, el terapeuta usa la revisión de voz dentro de su sesión clínica activa.
            </p>
          </Crd>
        </div>
      )}

      {tab === 'ESTADO_SERVICIO' && (
        <Crd className="p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-line pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-100 text-violet-600"><Cpu size={22} /></div>
            <div><h2 className="font-display text-lg font-semibold text-ink">Estado del servicio</h2><p className="text-xs text-ink-2">Consulta segura a través de AshaKids.</p></div>
          </div>
          {error ? (
            <StateView variant="error" message="No pudimos consultar el estado del servicio. Esto no afecta al pronóstico, que sigue desactivado por diseño." onRetry={() => void refreshHealth()} />
          ) : isLoading && !health ? (
            <StateView variant="loading" text="Consultando el estado del servicio…" />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StatusCard label="Conexión del servicio" value={online ? 'En línea' : 'Sin verificar'} ready={online} />
                <StatusCard label="Transcripción de voz" value={health?.modelo_listo ? 'Lista para usarse' : 'No disponible por ahora'} ready={health?.modelo_listo === true} />
                <StatusCard
                  label="Pronóstico de tratamiento"
                  value={health?.predictor_listo ? 'Modelo aprobado cargado' : 'Desactivado por diseño. Se activará cuando el equipo apruebe un modelo'}
                  ready={health?.predictor_listo === true}
                  calm={!health?.predictor_listo}
                />
              </div>
              <p className="mt-4 text-xs text-ink-2">El pronóstico es independiente de la salud del servicio: que esté desactivado es lo esperado y no indica una falla.</p>
              {health && (health.modelo_revision || health.dispositivo) && (
                <details className="mt-4 text-xs text-ink-2">
                  <summary className="cursor-pointer font-bold text-ink">Detalles técnicos para soporte</summary>
                  <p className="mt-2">Versión del modelo: {health.modelo_revision || 'No informada'}. Equipo de procesamiento: {health.dispositivo || 'No informado'}.</p>
                </details>
              )}
            </>
          )}
        </Crd>
      )}
    </PageShell>
  );
}

function StatusCard({ label, value, ready, calm = false }: { label: string; value: string; ready: boolean; calm?: boolean }) {
  const tone = ready ? 'text-ok-ink' : 'text-ink-2';
  return (
    <div className="rounded-2xl border border-line bg-surface-2 p-4">
      <p className="mb-1 text-xs font-bold text-ink-2">{label}</p>
      <p className={`flex items-start gap-2 text-sm font-black ${tone}`}>
        {ready ? <CheckCircle2 size={15} className="mt-0.5 shrink-0" /> : calm ? <PauseCircle size={15} className="mt-0.5 shrink-0" /> : <AlertCircle size={15} className="mt-0.5 shrink-0" />}
        <span className="min-w-0 break-words">{value}</span>
      </p>
    </div>
  );
}

export default AdminML;
