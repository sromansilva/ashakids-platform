import { Award, Compass, Gamepad2, Sparkles, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { View } from "@/shared/domain/types/navigation";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { StateView } from "@/shared/presentation/components/common/StateView";
import { RemoteFeedback } from "@/shared/presentation/components/common/RemoteFeedback";
import { useSelectedFamilyPatient } from "@/modules/padre/application/useSelectedFamilyPatient";
import { useRemote } from "@/shared/application/hooks/useRemoteData";
import { learningGames } from "@/modules/mundo_asha/infrastructure/learningGames";
import type { Patient } from "@/modules/clinica/domain/clinical";
import { getPacienteAvatarImage } from "@/core/config/avatars";
import { MundoAshaHome } from "./Sessions/MundoAshaHome";

function EducationalProgressPending({ title, go }: { title: string; go: (view: View) => void }) {
  return (
    <section className="p-4 sm:p-6 max-w-3xl mx-auto text-ink">
      <h1 className="font-display text-2xl font-bold mb-4">{title}</h1>
      <p className="text-base leading-relaxed text-ink-2 mb-6">
        Esta sección está pendiente. Puedes consultar los intentos guardados, puntos de práctica, nivel y medallas de cada hijo en Mundo ASHA.
      </p>
      <p className="text-base leading-relaxed text-ink-2 mb-6">
        Mundo ASHA tendrá mundos centrados en habilidades de lenguaje y niveles progresivos. Su contenido y los criterios de avance se revisarán en una etapa propia.
      </p>
      <Btn onClick={() => go("mundo-asha")}>Explorar mundos y prototipos</Btn>
    </section>
  );
}

function ChildSelector({
  id,
  childrenList,
  selectedId,
  onSelect,
}: {
  id: string;
  childrenList: Patient[];
  selectedId: number;
  onSelect: (id: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3 min-w-0">
      <label htmlFor={id} className="text-sm font-bold text-ink-2 shrink-0">
        Hijo o hija
      </label>
      <select
        id={id}
        value={selectedId}
        onChange={e => onSelect(Number(e.target.value))}
        className="min-h-[44px] w-full sm:w-auto max-w-full rounded-2xl border-2 border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink focus:border-violet-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-2"
      >
        {childrenList.map(p => (
          <option key={p.id_paciente} value={p.id_paciente}>
            {p.nombres_paciente} {p.apellidos_paciente}
          </option>
        ))}
      </select>
    </div>
  );
}

function NoChildrenNotice({ onGoToChildren }: { onGoToChildren: () => void }) {
  return (
    <StateView
      variant="empty"
      title="Aún no tienes hijos registrados"
      description="Para ver los mundos asignados y guardar el progreso, registra primero el perfil de tu hijo o hija en la pestaña «Mis hijos» de tu configuración."
      action={{ label: "Ir a Mis hijos", onClick: onGoToChildren }}
    />
  );
}

function formatMedalDate(fecha: string): string {
  return new Date(fecha).toLocaleDateString("es-PE", { timeZone: "America/Lima" });
}

export function MundoAshaAcademia({ go }: { go: (view: View) => void }) {
  return <EducationalProgressPending title="Academia ASHA" go={go} />;
}

export function MundoAshaRetos({ go }: { go: (view: View) => void }) {
  return <EducationalProgressPending title="Camino de los retos" go={go} />;
}

export function MundoAshaInsignias({ go }: { go: (view: View) => void }) {
  const navigate = useNavigate();
  const { patients, children, patient, selectPatient } = useSelectedFamilyPatient();
  const progress = useRemote(
    ["game-progress", patient?.id_paciente],
    signal => learningGames.progress(patient!.id_paciente, signal),
    !!patient
  );

  const medallas = progress.data?.medallas ?? [];

  return (
    <section className="w-full min-w-0 max-w-4xl mx-auto p-4 sm:p-6 space-y-6 text-ink">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">Insignias</h1>
          <p className="text-sm sm:text-base text-ink-2 mt-1">
            Medallas obtenidas al practicar en los mundos de Mundo ASHA.
          </p>
        </div>
        {patient && (
          <ChildSelector
            id="insignias-child"
            childrenList={children}
            selectedId={patient.id_paciente}
            onSelect={selectPatient}
          />
        )}
      </header>

      <RemoteFeedback
        pending={patients.isPending || (!!patient && progress.isPending)}
        error={patients.error || progress.error}
        retry={() => {
          void patients.refetch();
          if (patient) void progress.refetch();
        }}
      />

      {patients.isSuccess && children.length === 0 && (
        <NoChildrenNotice onGoToChildren={() => navigate("/padre/config?tab=hijos")} />
      )}

      {!patients.error && !progress.error && progress.isSuccess && patient && (
        medallas.length === 0 ? (
          <StateView
            variant="empty"
            title={`Aún no hay medallas para ${patient.nombres_paciente}`}
            description="Las medallas se obtienen al completar todos los niveles de un mundo con progreso. Algunas actividades solo registran participación y no otorgan medallas."
            action={{ label: "Explorar mundos", onClick: () => go("mundo-asha") }}
          />
        ) : (
          <div className="space-y-4">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4" aria-label="Medallas obtenidas">
              {medallas.map(medalla => (
                <li key={medalla.codigo} className="min-w-0">
                  <Crd tone="violet" className="p-4 sm:p-5 h-full flex items-start gap-3.5">
                    <div className="h-11 w-11 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
                      <Award className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h2 className="font-display text-lg font-bold text-ink break-words">
                        {medalla.nombre}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-ink-3">
                          {formatMedalDate(medalla.fecha)}
                        </span>
                      </div>
                    </div>
                  </Crd>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Btn variant="outline" onClick={() => go("mundo-asha")}>
                Explorar mundos
              </Btn>
            </div>
          </div>
        )
      )}
    </section>
  );
}

export function MundoAshaPerfil({ go }: { go: (view: View) => void }) {
  const navigate = useNavigate();
  const { patients, children, patient, selectPatient } = useSelectedFamilyPatient();
  const progress = useRemote(
    ["game-progress", patient?.id_paciente],
    signal => learningGames.progress(patient!.id_paciente, signal),
    !!patient
  );

  return (
    <section className="w-full min-w-0 max-w-4xl mx-auto p-4 sm:p-6 space-y-6 text-ink">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">Perfil de jugador</h1>
          <p className="text-sm sm:text-base text-ink-2 mt-1">
            Resumen de práctica y avance en Mundo ASHA.
          </p>
        </div>
        {patient && children.length > 1 && (
          <ChildSelector
            id="perfil-child"
            childrenList={children}
            selectedId={patient.id_paciente}
            onSelect={selectPatient}
          />
        )}
      </header>

      <RemoteFeedback
        pending={patients.isPending || (!!patient && progress.isPending)}
        error={patients.error || progress.error}
        retry={() => {
          void patients.refetch();
          if (patient) void progress.refetch();
        }}
      />

      {patients.isSuccess && children.length === 0 && (
        <NoChildrenNotice onGoToChildren={() => navigate("/padre/config?tab=hijos")} />
      )}

      {!patients.error && !progress.error && progress.isSuccess && patient && progress.data && (
        <div className="space-y-6">
          <Crd tone="plain" className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={getPacienteAvatarImage(patient.avatar_nombre)}
                alt={`Avatar de ${patient.nombres_paciente} ${patient.apellidos_paciente}`}
                className="h-14 w-14 rounded-full object-cover border-2 border-violet-200 bg-violet-50 shrink-0"
              />
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-ink break-words">
                  {patient.nombres_paciente} {patient.apellidos_paciente}
                </h2>
                <p className="text-sm text-ink-2">
                  Nivel {progress.data.nivel} · Próximo nivel: {progress.data.experiencia_siguiente_nivel} puntos
                </p>
              </div>
            </div>
            <Btn onClick={() => go("mundo-asha")}>
              <Compass className="w-4 h-4 mr-2" aria-hidden="true" />
              Explorar mundos
            </Btn>
          </Crd>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Crd tone="violet" className="p-4 sm:p-5 space-y-1">
              <div className="flex items-center gap-2 text-violet-700">
                <Trophy className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-xs font-extrabold text-ink-2">Nivel</span>
              </div>
              <p className="font-display text-2xl font-bold text-ink">{progress.data.nivel}</p>
            </Crd>

            <Crd tone="teal" className="p-4 sm:p-5 space-y-1">
              <div className="flex items-center gap-2 text-teal-700">
                <Sparkles className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-xs font-extrabold text-ink-2">Experiencia</span>
              </div>
              <p className="font-display text-2xl font-bold text-ink">
                {progress.data.experiencia} <span className="text-sm font-sans font-semibold text-ink-2">puntos</span>
              </p>
            </Crd>

            <Crd tone="orange" className="p-4 sm:p-5 space-y-1">
              <div className="flex items-center gap-2 text-orange-700">
                <Award className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-xs font-extrabold text-ink-2">Medallas</span>
              </div>
              <p className="font-display text-2xl font-bold text-ink">{progress.data.medallas.length}</p>
            </Crd>

            <Crd tone="plain" className="p-4 sm:p-5 space-y-1">
              <div className="flex items-center gap-2 text-ink-2">
                <Gamepad2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-xs font-extrabold text-ink-2">Intentos de nivel</span>
              </div>
              <p className="font-display text-2xl font-bold text-ink">{progress.data.intentos_totales}</p>
            </Crd>
          </div>
        </div>
      )}
    </section>
  );
}

export function PadreRecompensas({ go }: { go: (view: View) => void }) {
  return <MundoAshaHome go={go} />;
}
