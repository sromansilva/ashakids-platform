import { useContext, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Award, Sparkles } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { View } from '@/shared/domain/types/navigation';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { RemoteFeedback } from '@/shared/presentation/components/common/RemoteFeedback';
import { useSelectedFamilyPatient } from '@/modules/padre/application/useSelectedFamilyPatient';
import { useAuth } from '@/modules/auth/application/useAuth';
import { useRemote } from '@/shared/application/hooks/useRemoteData';
import { learningGames, type GameProgress } from '@/modules/mundo_asha/infrastructure/learningGames';
import type { WorldArea } from '@/modules/clinica/domain/clinical';
import { DemoWorldPlayer } from './DemoWorldPlayer';
import { WorldMap } from './WorldMap';
import { FamilyImmersionContext } from '@/core/layouts/FamilyImmersionContext';
import './world-map.css';

export function MundoAshaHome({ go }: { go: (view: View) => void; padrePlan?: 'exploracion' | 'familia' }) {
  const { active: soundImmersionActive } = useContext(FamilyImmersionContext);
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { patients, children, patient, selectPatient } = useSelectedFamilyPatient();
  const family = role === 'PADRE';
  const queryClient = useQueryClient();
  const catalog = useQuery({ queryKey: ['public-basic-worlds'], queryFn: ({ signal }) => learningGames.catalog(signal), enabled: !family });
  const progress = useRemote(['game-progress', patient?.id_paciente], signal => learningGames.progress(patient!.id_paciente, signal), family && !!patient);
  const [search, setSearch] = useSearchParams();
  const requested = search.get('world');
  const [worldId, setWorldId] = useState<WorldArea | null>(null);
  const worlds = progress.data?.mundos ?? [];
  const world = worlds.find(w => w.asignado && w.id === (worldId ?? requested));
  function saved(value: GameProgress) { queryClient.setQueryData([user?.id_usuario, 'game-progress', value.id_paciente], value); }
  return <section className={`asha-worlds${soundImmersionActive ? ' asha-worlds--sound-immersive' : ''}`}><div className={`asha-worlds-inner${soundImmersionActive ? ' asha-worlds-inner--sound-immersive' : ''}`}>
    {!soundImmersionActive && <header className="asha-worlds-header"><div><h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">Mundo ASHA</h1><p>Una pequeña aventura en cada nivel.</p></div><span className="asha-worlds-badge"><Sparkles size={18} aria-hidden="true"/> Cinco mundos por descubrir</span></header>}
    {!family ? <><p>Ingresa como familia para practicar en los mundos asignados a cada niño.</p><Btn size="lg" onClick={() => go('login')}>Ingresar</Btn><RemoteFeedback pending={catalog.isPending} error={catalog.error} retry={() => void catalog.refetch()}/><ul>{catalog.data?.map(w => <li key={w.id}><h2 className="font-display">{w.name}</h2><p>{w.description} · {w.levels.length} niveles básicos.</p></li>)}</ul></> : <>
      <RemoteFeedback pending={patients.isPending || (!!patient && progress.isPending)} error={patients.error || progress.error} retry={() => { void patients.refetch(); if (patient) void progress.refetch(); }}/>
      {patient && !soundImmersionActive && <div className="asha-explorer-bar"><div className="asha-explorer-child"><label htmlFor="learning-child">Hijo o hija</label><select id="learning-child" value={patient.id_paciente} onChange={e => { selectPatient(Number(e.target.value)); setWorldId(null); setSearch({}); }}>{children.map(p => <option key={p.id_paciente} value={p.id_paciente}>{p.nombres_paciente} {p.apellidos_paciente}</option>)}</select></div>
        {progress.data && !progress.error && <div className="asha-explorer-progress"><p className="asha-explorer-score">Nivel {progress.data.nivel} · {progress.data.experiencia} puntos de práctica · {progress.data.medallas.length} {progress.data.medallas.length === 1 ? 'medalla' : 'medallas'}</p><progress aria-label="Avance para el próximo nivel" max={200} value={progress.data.experiencia % 200}/><p>{progress.data.intentos_totales} intentos de nivel · Próximo nivel: {progress.data.experiencia_siguiente_nivel} puntos.</p></div>}
      </div>}
      {requested && progress.isSuccess && !progress.error && !world && <p role="status" className="asha-world-notice">Este mundo no está habilitado para el niño seleccionado. Puedes elegir otro niño o consultar los mundos asignados por su terapeuta.</p>}
      {!patients.error && !progress.error && progress.isSuccess && patient && (world ? <DemoWorldPlayer key={`${user?.id_usuario}:${patient.id_paciente}:${world.id}`} world={world} patientId={patient.id_paciente} birthDate={patient.fecha_nacimiento} onSaved={saved} back={() => { setWorldId(null); setSearch({}); }}/> : <section aria-label="Mundos asignados">
        <div className="asha-map-heading"><div><h2 className="font-display text-xl sm:text-2xl font-semibold text-ink">Elige tu mundo, {patient.nombres_paciente}</h2><p>Explora una isla para ver sus niveles.</p></div><span>Mapa de aventuras</span></div>
        <WorldMap worlds={worlds} onOpen={setWorldId}/>
        {!worlds.some(w => w.asignado) ? <div className="asha-world-notice"><h2 className="font-display">Mundos pendientes para {patient.nombres_paciente}</h2><p>El profesional puede asignar los cinco mundos desde el plan de este niño.</p><Btn size="lg" onClick={() => navigate('/padre?section=journey')}>Ver el recorrido de mi hijo</Btn></div> : worlds.some(w => !w.asignado) && <p className="asha-map-help">Los mundos pendientes se habilitan cuando el terapeuta los asigna en el plan de tu hijo.</p>}
      </section>)}
      {!soundImmersionActive && progress.data?.medallas.length ? <section className="asha-world-medals"><h2 className="font-display"><Award size={22} aria-hidden="true"/> Medallas del perfil</h2><ul>{progress.data.medallas.map(m => <li key={m.codigo}>{m.nombre} · {new Date(m.fecha).toLocaleDateString('es-PE', { timeZone: 'America/Lima' })}</li>)}</ul></section> : null}
      {patients.isSuccess && children.length === 0 && <section className="asha-world-notice" aria-labelledby="asha-empty-children-heading"><h2 id="asha-empty-children-heading" className="font-display">Aún no tienes hijos registrados</h2><p>Para ver los mundos asignados y guardar el progreso, registra primero el perfil de tu hijo o hija en la pestaña «Mis hijos» de tu configuración.</p><Btn size="lg" onClick={() => navigate('/padre/config?tab=hijos')}>Ir a Mis hijos</Btn></section>}
    </>}
    {!soundImmersionActive && <p role="note" className="asha-map-help">Al terminar, guardamos que jugó. Los juegos no reemplazan la terapia.</p>}
  </div></section>;
}
