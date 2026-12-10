import { useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { ChevronLeft, Volume2, Pause, Play, HelpCircle } from "lucide-react";

import type { View } from "@/shared/domain/types/navigation";
import type { PhonemeTarget } from "@/modules/clinica/domain/clinical";
import { useSelectedFamilyPatient } from "@/modules/padre/application/useSelectedFamilyPatient";
import { useRemote } from "@/shared/application/hooks/useRemoteData";
import { learningGames } from "@/modules/mundo_asha/infrastructure/learningGames";

import { Crd } from "@/shared/presentation/components/common/Crd";







import { speakForChild } from "@/modules/padre/presentation/Sessions/speakForChild";





type LabyrinthStage = {
  level: number;
  fragment: string;
  fullText: string;
  question: string;
  options: { key: string; label: string }[];
  answer: string;
  hint: string;
  emoji: string;
};
type LabyrinthTarget = PhonemeTarget;
type SessionSnapshot = {
  patientId: number;
  patientName: string;
  progressVersion: string;
  canRecord: boolean;
};

const RR_STAGES: LabyrinthStage[] = [
  { level: 15, fragment: "El perro de Roque no tiene rabo", fullText: "El perro de Roque no tiene rabo", question: "¿Qué no tiene el perro de Roque?", options: [{ key: "rabo", label: "Rabo" }, { key: "nombre", label: "Nombre" }, { key: "casa", label: "Casa" }], answer: "rabo", hint: "Escucha la última palabra del trabalenguas: «no tiene…»", emoji: "🐶" },
  { level: 16, fragment: "porque Ramón Ramírez se lo ha robado", fullText: "porque Ramón Ramírez se lo ha robado", question: "¿Quién le robó el rabo al perro?", options: [{ key: "ramon", label: "Ramón Ramírez" }, { key: "roque", label: "Roque" }, { key: "nadie", label: "Nadie" }], answer: "ramon", hint: "¿Recuerdas qué nombre empieza con R en el trabalenguas?", emoji: "🦹" },
  { level: 17, fragment: "El perro de Roque no tiene rabo porque Ramón Ramírez se lo ha robado", fullText: "El perro de Roque no tiene rabo porque Ramón Ramírez se lo ha robado", question: "¿Cuántas veces aparece la letra R en el trabalenguas completo?", options: [{ key: "4", label: "4 veces" }, { key: "7", label: "7 veces" }, { key: "10", label: "10 veces" }], answer: "7", hint: "Roque, Ramón, Ramírez, rabo, robado… cuenta las R mayúsculas y minúsculas.", emoji: "🌀" },
];

const R_STAGES: LabyrinthStage[] = [
  { level: 18, fragment: "El caracol recorre despacio el sendero", fullText: "El caracol recorre despacio el sendero", question: "¿Qué animal avanza por el sendero?", options: [{ key: "caracol", label: "Caracol" }, { key: "mariposa", label: "Mariposa" }, { key: "gato", label: "Gato" }], answer: "caracol", hint: "Escucha el nombre del animal que avanza despacio.", emoji: "🐌" },
  { level: 19, fragment: "María prepara una pera madura", fullText: "María prepara una pera madura", question: "¿Qué prepara María?", options: [{ key: "pera", label: "Una pera" }, { key: "carta", label: "Una carta" }, { key: "sombrero", label: "Un sombrero" }], answer: "pera", hint: "Recuerda qué fruta aparece en la frase.", emoji: "🍐" },
  { level: 20, fragment: "La mariposa se posa sobre una flor", fullText: "La mariposa se posa sobre una flor", question: "¿Dónde descansa la mariposa?", options: [{ key: "flor", label: "En una flor" }, { key: "rio", label: "En el río" }, { key: "casa", label: "En una casa" }], answer: "flor", hint: "Escucha dónde se posa la mariposa.", emoji: "🦋" },
];

const S_STAGES: LabyrinthStage[] = [
  { level: 21, fragment: 'Susi siembra siete semillas en su jardín', fullText: 'Susi siembra siete semillas en su jardín', question: '¿Qué siembra Susi?', options: [{ key: 'semillas', label: 'Semillas' }, { key: 'platanos', label: 'Plátanos' }, { key: 'trenes', label: 'Trenes' }], answer: 'semillas', hint: 'Escucha qué guarda Susi en la tierra.', emoji: '🌱' },
  { level: 22, fragment: 'El sapo salta sobre una silla', fullText: 'El sapo salta sobre una silla', question: '¿Qué animal salta?', options: [{ key: 'sapo', label: 'Sapo' }, { key: 'perro', label: 'Perro' }, { key: 'tigre', label: 'Tigre' }], answer: 'sapo', hint: 'Escucha el nombre del animal que salta.', emoji: '🐸' },
  { level: 23, fragment: 'Sara usa su sombrero azul', fullText: 'Sara usa su sombrero azul', question: '¿Qué usa Sara?', options: [{ key: 'sombrero', label: 'Sombrero' }, { key: 'plato', label: 'Plato' }, { key: 'tren', label: 'Tren' }], answer: 'sombrero', hint: 'Mira qué lleva Sara en la cabeza.', emoji: '👒' },
];

const PL_STAGES: LabyrinthStage[] = [
  { level: 24, fragment: 'Pluto planta plátanos en la plaza', fullText: 'Pluto planta plátanos en la plaza', question: '¿Qué planta Pluto?', options: [{ key: 'platanos', label: 'Plátanos' }, { key: 'semillas', label: 'Semillas' }, { key: 'trenes', label: 'Trenes' }], answer: 'platanos', hint: 'Escucha qué fruta planta Pluto.', emoji: '🍌' },
  { level: 25, fragment: 'La pluma azul está sobre el plato', fullText: 'La pluma azul está sobre el plato', question: '¿Qué está sobre el plato?', options: [{ key: 'pluma', label: 'La pluma' }, { key: 'sapo', label: 'El sapo' }, { key: 'tren', label: 'El tren' }], answer: 'pluma', hint: 'Busca el objeto azul que está encima del plato.', emoji: '🪶' },
  { level: 26, fragment: 'Clara limpia los platos', fullText: 'Clara limpia los platos', question: '¿Qué limpia Clara?', options: [{ key: 'platos', label: 'Los platos' }, { key: 'semillas', label: 'Las semillas' }, { key: 'sombrero', label: 'El sombrero' }], answer: 'platos', hint: 'Escucha qué objetos deja limpios Clara.', emoji: '🍽️' },
];

const TR_STAGES: LabyrinthStage[] = [
  { level: 27, fragment: 'El tren atraviesa el puente', fullText: 'El tren atraviesa el puente', question: '¿Qué vehículo cruza el puente?', options: [{ key: 'tren', label: 'Tren' }, { key: 'barco', label: 'Barco' }, { key: 'avion', label: 'Avión' }], answer: 'tren', hint: 'Escucha qué vehículo pasa por la vía.', emoji: '🚂' },
  { level: 28, fragment: 'Trini trae tres trompos', fullText: 'Trini trae tres trompos', question: '¿Qué trae Trini?', options: [{ key: 'trompos', label: 'Tres trompos' }, { key: 'platos', label: 'Tres platos' }, { key: 'semillas', label: 'Tres semillas' }], answer: 'trompos', hint: 'Escucha qué juguetes trae Trini.', emoji: '🪀' },
  { level: 29, fragment: 'El tractor trabaja tras el trigal', fullText: 'El tractor trabaja tras el trigal', question: '¿Qué vehículo trabaja?', options: [{ key: 'tractor', label: 'Tractor' }, { key: 'tren', label: 'Tren' }, { key: 'barco', label: 'Barco' }], answer: 'tractor', hint: 'Escucha qué máquina trabaja cerca del trigal.', emoji: '🚜' },
];

const STAGES_BY_PHONEME: Record<LabyrinthTarget, LabyrinthStage[]> = {
  '/rr/': RR_STAGES,
  '/r/': R_STAGES,
  '/s/': S_STAGES,
  '/pl/': PL_STAGES,
  '/tr/': TR_STAGES,
};
const SUPPORTED_TARGETS: LabyrinthTarget[] = ['/rr/', '/r/', '/s/', '/pl/', '/tr/'];

export function MundoAshaLaberinto({ go }: { go: (v: View) => void }) {
  const { patients, patient } = useSelectedFamilyPatient();
  const progress = useRemote(['game-progress', patient?.id_paciente], signal => learningGames.progress(patient!.id_paciente, signal), !!patient);
  const language = progress.error ? undefined : progress.data?.mundos.find((world) => world.id === 'LENGUAJE');
  const recommendedPhonemes = language?.fonemas_recomendados ?? [];
  const recommendedTargets = SUPPORTED_TARGETS.filter((target) => recommendedPhonemes.includes(target));
  const preferredTargets: LabyrinthTarget[] = ['/r/', '/rr/', '/s/', '/pl/', '/tr/'];
  const recommendedTarget = preferredTargets.find((target) => recommendedPhonemes.includes(target)) ?? null;
  const isCheckingPlan = patients.isPending || (!!patient && progress.isPending);

  type Phase = "pre" | "playing" | "paused" | "done";
  const [phase, setPhase] = useState<Phase>("pre");
  const [stage, setStage] = useState(0);
  const [repeats, setRepeats] = useState<number[]>([0, 0, 0]);
  const [attempts, setAttempts] = useState(0);
  const [savedAttempts, setSavedAttempts] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [simPlaying, setSimPlaying] = useState(false);
  const [startTime, setStartTime] = useState(Date.now());
  const [selectedTarget, setSelectedTarget] = useState<LabyrinthTarget | null>(null);
  const [activePhoneme, setActivePhoneme] = useState<LabyrinthTarget | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [sessionSnapshot, setSessionSnapshot] = useState<SessionSnapshot | null>(null);
  const savingRef = useRef(false);
  const mountedRef = useRef(true);
  const attemptKeys = useRef(new Map<number, string>());
  const stageStartedAt = useRef(Date.now());

  const getSpeechSynthesis = () =>
    typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

  const cancelSpeech = () => {
    try { getSpeechSynthesis()?.cancel(); } catch { /* ignore */ }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelSpeech();
    };
  }, []);

  // La guardia va tras todos los hooks para respetar el orden de hooks entre renders.
  if (!sessionSnapshot && patients.isSuccess && (!patient || (progress.isSuccess && !language?.asignado))) {
    return <Navigate to="/mundo-asha" replace />;
  }

  const stages = activePhoneme ? STAGES_BY_PHONEME[activePhoneme] : STAGES_BY_PHONEME['/rr/'];
  const cur = stages[stage];
  const targetToStart = selectedTarget ?? recommendedTarget ?? '/rr/';
  const elapsedSec = Math.round((Date.now() - startTime) / 1000);
  const isRecommended = Boolean(language?.asignado && language.recomendado_esta_semana && recommendedTargets.includes(targetToStart));
  const profileMismatch = Boolean(sessionSnapshot && (phase === "playing" || phase === "paused") && patient?.id_paciente !== sessionSnapshot.patientId);

  const fmtDur = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")} min`;

  const start = (target: LabyrinthTarget = targetToStart) => {
    if (!patient) return;
    const patientName = `${patient.nombres_paciente} ${patient.apellidos_paciente}`.trim() || 'este perfil';
    setSessionSnapshot({
      patientId: patient.id_paciente,
      patientName,
      progressVersion: progress.data?.version ?? 'basica-1',
      canRecord: Boolean(language?.asignado && language.recomendado_esta_semana && recommendedPhonemes.includes(target)),
    });
    setActivePhoneme(target);
    setPhase("playing");
    setStage(0);
    setRepeats([0, 0, 0]);
    setAttempts(0);
    setSavedAttempts(0);
    setCorrect(0);
    setSelected(null);
    setSaveError('');
    setSaving(false);
    savingRef.current = false;
    attemptKeys.current.clear();
    setStartTime(Date.now());
    stageStartedAt.current = Date.now();
  };

  const playFragment = (text: string) => {
    const finishSpeech = () => {
      if (mountedRef.current) setSimPlaying(false);
    };
    setRepeats(prev => { const n = [...prev]; n[stage] = (n[stage] || 0) + 1; return n; });
    try {
      const synth = getSpeechSynthesis();
      if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
        setSimPlaying(false);
        return;
      }
      cancelSpeech();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-ES';
      utterance.rate = 0.9;
      utterance.onstart = () => { if (mountedRef.current) setSimPlaying(true); };
      utterance.onend = finishSpeech;
      utterance.onerror = finishSpeech;
      setSimPlaying(true);
      synth.speak(utterance);
    } catch {
      finishSpeech();
    }
  };

  const recordAndAdvance = async (key: string, stageIndex: number) => {
    if (savingRef.current || !sessionSnapshot || patient?.id_paciente !== sessionSnapshot.patientId) return;
    const selectedStage = stages[stageIndex];
    const selectedOption = selectedStage.options.find((option) => option.key === key);
    if (!selectedOption) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError('');
    try {
      if (sessionSnapshot.canRecord && activePhoneme) {
        const attemptKey = attemptKeys.current.get(stageIndex) ?? crypto.randomUUID();
        attemptKeys.current.set(stageIndex, attemptKey);
        await learningGames.attempt(sessionSnapshot.patientId, 'LENGUAJE', {
          clave_intento: attemptKey,
          version: sessionSnapshot.progressVersion,
          nivel: selectedStage.level,
          respuestas: [selectedOption.label],
          duracion_segundos: Math.max(0, Math.min(3600, Math.floor((Date.now() - stageStartedAt.current) / 1000))),
          ayudas_usadas: Math.max(0, repeats[stageIndex] ?? 0),
        });
        setSavedAttempts((count) => count + 1);
        void progress.refetch();
      }
      const correctAnswer = key === selectedStage.answer;
      setAttempts((count) => count + 1);
      if (correctAnswer) setCorrect((count) => count + 1);
      window.setTimeout(() => {
        setSelected(null);
        if (stageIndex < stages.length - 1) {
          setStage(stageIndex + 1);
          stageStartedAt.current = Date.now();
        } else setPhase("done");
      }, 700);
    } catch {
      setSaveError('No se pudo guardar este intento. Reintenta para conservar tu progreso.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const choose = (key: string) => {
    if (selected !== null || savingRef.current || profileMismatch || simPlaying) return;
    setSelected(key);
    void recordAndAdvance(key, stage);
  };

  const pct = attempts > 0 ? Math.round((correct / stages.length) * 100) : 0;

  // ── PRE ──
  if (phase === "pre") return (
    <div className="min-h-screen bg-canvas font-sans">
      <div className="relative overflow-hidden px-4 sm:px-8 pt-8 pb-6 bg-violet-700">
        <div className="absolute -top-8 -right-8 w-44 h-44 rounded-full bg-white/10" />
        <button type="button" onClick={() => go("mundo-asha")} className="flex items-center gap-1.5 min-h-11 text-sm font-bold text-violet-100 hover:text-white mb-4 transition-colors">
          <ChevronLeft size={16} /> Volver a Mi mundo
        </button>
        <div className="flex items-center gap-5 max-w-2xl mx-auto">
          <span className="text-7xl">🌀</span>
          <div>
            <p className="text-xs font-bold text-violet-200 mb-1">Laberinto de Trabalenguas</p>
            <h1 className="font-display text-3xl font-bold text-white">Trabalenguas nivel 2</h1>
            <div className="flex gap-2 mt-2 flex-wrap">
              {isCheckingPlan && <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-white/20 text-white">Consultando tu plan…</span>}
              {isRecommended && <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-ok text-white">Recomendada para {targetToStart}</span>}
              {!isCheckingPlan && !isRecommended && <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-white/20 text-white">Práctica libre · sin registro</span>}
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white/20 text-white">~5 min</span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white/20 text-white">3 etapas</span>
            </div>
          </div>
        </div>
      </div>
      <div className="max-w-xl mx-auto px-4 py-8 flex flex-col gap-4">
        <Crd className="p-5">
          <h2 className="font-display font-bold text-ink text-lg mb-1">Tu misión en el laberinto</h2>
          <p className="text-sm text-ink-2 font-medium leading-relaxed mb-4">
            Recorre el laberinto de palabras por etapas. Escucha cada fragmento, repítelo y responde la pregunta para avanzar. ¡3 etapas te separan de la salida!
          </p>
          <div className="flex flex-col gap-2 mb-4">
            {[
              { icon: "🎧", label: "Escucha el fragmento usando síntesis de voz" },
              { icon: "🗣️", label: "Repite el trabalenguas en voz alta" },
              { icon: "❓", label: "Responde la pregunta para avanzar a la siguiente etapa" },
              { icon: "🔇", label: "No se graba audio · solo interacción con botones" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-ink-2 font-medium">
                <span>{item.icon}</span><span>{item.label}</span>
              </div>
            ))}
          </div>
          <div className="rounded-xl p-3 bg-warn-soft border border-warn/40">
            <p className="text-xs font-bold text-warn-ink leading-snug">
              Privacidad: La síntesis de voz es local. No se graba ni almacena audio.
            </p>
          </div>
          <fieldset className="rounded-xl border border-violet-200 bg-violet-50 p-3">
            <legend className="px-1 text-xs font-extrabold text-violet-900">Elige el sonido del trabalenguas</legend>
            <div role="group" aria-label="Selecciona el sonido" className="flex flex-wrap gap-2">
              {SUPPORTED_TARGETS.map((target) => {
                const recommended = Boolean(language?.asignado && language.recomendado_esta_semana && recommendedTargets.includes(target));
                const selected = targetToStart === target;
                return <button
                  key={target}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`Practicar ${target}${recommended ? ' recomendado esta semana' : ''}`}
                  onClick={() => setSelectedTarget(target)}
                  className={`min-h-11 min-w-11 rounded-lg border px-3 py-2 text-sm font-extrabold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${selected ? 'border-violet-700 bg-violet-700 text-white' : 'border-violet-200 bg-white text-violet-900'}`}
                >
                  {target}{recommended ? ' · recomendado' : ''}
                </button>;
              })}
            </div>
            {recommendedTargets.length > 1 && <p className="mt-2 text-xs text-violet-900">Tu plan incluye varios sonidos. Puedes elegir cuál practicar primero.</p>}
          </fieldset>
          {progress.error && <p role="status" className="text-xs text-amber-800">No pudimos verificar tu plan; esta visita no guardará el progreso.</p>}
        </Crd>
        <button type="button" onClick={() => start()} disabled={isCheckingPlan} className="flex items-center justify-center gap-2 min-h-12 py-3.5 rounded-2xl font-display font-bold text-base text-surface bg-violet-600 asha-press asha-press-violet disabled:opacity-60">
          <Play size={16} /> {isCheckingPlan ? 'Consultando…' : 'Entrar al laberinto'}
        </button>
      </div>
    </div>
  );

  // ── DONE ──
  if (phase === "done") return (
    <div className="min-h-screen bg-canvas font-sans">
      {/* Header */}
      <div className="text-center px-6 pt-8 pb-5 bg-violet-700">
        <div className="text-5xl mb-2">🎉</div>
        <h2 className="font-display text-2xl font-bold text-white mb-1">¡Actividad completada!</h2>
        <p className="text-white/90 text-sm font-medium">Trabalenguas nivel 2 · Laberinto de Trabalenguas</p>
      </div>
      <div className="max-w-xl mx-auto px-4 py-6 space-y-4">
        <div className="rounded-2xl text-center py-5 border-2 border-violet-200 bg-violet-50">
          <p className="font-display text-3xl font-bold text-violet-800">{correct} de {stages.length} respuestas correctas</p>
          <p className="text-xs font-bold text-violet-700 mt-1">{savedAttempts > 0 ? 'Práctica lúdica guardada para seguimiento.' : 'Esta visita no se guarda en el seguimiento.'}</p>
        </div>

        {/* Stats */}
        <Crd className="p-5">
          <p className="text-xs font-bold text-ink-3 mb-3">Tu participación</p>
          <div className="grid grid-cols-2 gap-3 mb-4">
            {[
              { icon: "🌀", label: "Etapas completadas", val: `${stages.length} de ${stages.length}` },
              { icon: "✅", label: "Respuestas correctas", val: String(correct) },
              { icon: "❌", label: "Errores", val: String(stages.length - correct) },
              { icon: "⏱️", label: "Duración", val: fmtDur(elapsedSec) },
              { icon: "🔁", label: "Escuchas totales", val: repeats.reduce((a, b) => a + b, 0).toString() },
              { icon: "🎯", label: "Resultado", val: `${pct} %` },
            ].map(s => (
              <div key={s.label} className="rounded-xl p-3 text-center bg-violet-50">
                <p className="text-xl mb-0.5">{s.icon}</p>
                <p className="font-extrabold text-ink text-lg">{s.val}</p>
                <p className="text-xs text-ink-3 font-medium">{s.label}</p>
              </div>
            ))}
          </div>
          {/* Feedback message */}
          <div className="rounded-xl p-3 bg-violet-100 border border-violet-300">
            <p className="text-sm font-bold text-violet-800 leading-relaxed">
              {pct >= 90
                ? "¡Encontraste la salida del laberinto! Completaste el trabalenguas con gran esfuerzo."
                : pct >= 70
                  ? "¡Ya casi llegas a la salida! Repite lentamente cada fragmento y sigue avanzando."
                  : "¡Buen intento! Los trabalenguas se dominan paso a paso. Puedes escucharlo y practicar nuevamente."}
            </p>
          </div>
        </Crd>

        {/* Disclaimer */}
        <div className="rounded-xl p-3 bg-warn-soft border border-warn/40">
          <p className="text-xs text-warn-ink text-center">Este resumen refleja tu participación, no un resultado clínico. El análisis del avance corresponde únicamente al terapeuta.</p>
        </div>

        {/* Actions */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => start(activePhoneme ?? targetToStart)}
              className="min-h-11 py-3 rounded-2xl font-extrabold text-surface text-sm bg-violet-600 asha-press asha-press-violet">
              Volver a jugar
            </button>
            <button type="button" onClick={() => go("mundo-asha")}
              className="min-h-11 py-3 rounded-2xl font-bold text-sm border-2 border-line-strong text-ink-2 bg-surface asha-press asha-press-light">
              Elegir otra
            </button>
          </div>
          <button type="button" onClick={() => go("mundo-asha")}
            className="w-full min-h-11 py-2.5 rounded-2xl font-bold text-sm border-2 border-line-strong text-ink bg-surface asha-press asha-press-light">
            Volver a Mi mundo
          </button>
        </div>
      </div>
    </div>
  );

  // ── PLAYING ──
  return (
    <div className="min-h-screen bg-canvas font-sans">
      {/* Topbar */}
      <div className="relative px-4 sm:px-8 pt-5 pb-4 bg-violet-700">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <button type="button" onClick={() => { setSessionSnapshot(null); setPhase("pre"); }} className="flex items-center gap-1.5 min-h-11 text-sm font-bold text-violet-100 hover:text-white transition-colors">
            <ChevronLeft size={16} /> Salir
          </button>
          {/* Stage dots */}
          <div className="flex items-center gap-2">
            {stages.map((_, i) => (
              <div key={i} className={`w-2.5 h-2.5 rounded-full transition-all ${i < stage ? 'bg-white' : i === stage ? 'bg-violet-300' : 'bg-white/30'}`} />
            ))}
            <span className="text-xs font-bold text-violet-100 ml-1">Etapa {stage + 1}/{stages.length}</span>
          </div>
          <button type="button" onClick={() => setPhase(phase === "paused" ? "playing" : "paused")}
            aria-label={phase === "paused" ? "Continuar" : "Pausar"}
            className="min-h-11 min-w-11 flex items-center justify-center p-2 rounded-xl text-violet-100 hover:text-white transition-colors">
            {phase === "paused" ? <Play size={18} /> : <Pause size={18} />}
          </button>
        </div>
      </div>

      {phase === "paused" || profileMismatch ? (
        <div className="max-w-xl mx-auto px-4 py-10 text-center">
          <div className="text-5xl mb-4">⏸</div>
          <h3 className="font-display font-bold text-ink text-xl mb-2">
            {profileMismatch ? "Cambio de perfil detectado" : "Actividad pausada"}
          </h3>
          {profileMismatch && sessionSnapshot ? (
            <div role="alert" className="rounded-2xl border border-warn/40 bg-warn-soft p-4 text-sm text-warn-ink mb-5 text-left">
              <p className="font-bold mb-1">Esta partida está vinculada a {sessionSnapshot.patientName}.</p>
              <p>Para evitar guardar el progreso en otro perfil, las respuestas están bloqueadas. Vuelve a seleccionar a {sessionSnapshot.patientName} para continuar.</p>
            </div>
          ) : (
            <p className="text-sm text-ink-3 mb-5">Continúa cuando estés listo.</p>
          )}
          <div className="flex gap-3 justify-center">
            <button type="button" onClick={() => setPhase("playing")} disabled={profileMismatch} className="flex items-center gap-2 min-h-11 px-5 py-2.5 rounded-2xl font-extrabold text-sm text-surface bg-violet-600 asha-press asha-press-violet disabled:opacity-50">
              <Play size={15} /> Continuar
            </button>
            <button type="button" onClick={() => go("mundo-asha")} className="flex items-center gap-2 min-h-11 px-5 py-2.5 rounded-2xl font-extrabold text-sm border-2 border-line-strong text-ink bg-surface asha-press asha-press-light">
              Salir
            </button>
          </div>
        </div>
      ) : (
        <div className="max-w-xl mx-auto px-4 py-6">
          <Crd className="p-5 mb-4">
            {/* Fragment display */}
            <div className="text-center mb-6">
              <div className="text-5xl mb-3">{cur.emoji}</div>
              <p className="text-xs font-extrabold text-violet-700 mb-2">Etapa {stage + 1} de {stages.length}</p>
              <div className="rounded-2xl px-5 py-4 mb-3 bg-violet-100">
                <p className="text-xl font-extrabold text-ink leading-relaxed">{cur.fragment}</p>
              </div>
              <p className="text-xs text-ink-3">Escuchas de este fragmento: {repeats[stage]}</p>
            </div>

            {/* Listen button */}
            <button
              type="button"
              onClick={() => playFragment(cur.fullText)}
              disabled={simPlaying}
              aria-label="Escuchar fragmento en síntesis de voz"
              className={`w-full min-h-11 flex items-center justify-center gap-2 py-3 px-4 rounded-2xl font-extrabold text-sm border-2 mb-4 transition-all ${simPlaying ? "border-violet-300 bg-violet-100 text-violet-700" : "border-violet-300 bg-surface text-violet-700 hover:bg-violet-50"}`}>
              <Volume2 size={16} aria-hidden />
              {simPlaying ? "Reproduciendo…" : "Escuchar fragmento"}
              <span className="ml-auto text-xs font-normal text-ink-3">síntesis de voz</span>
            </button>

            {/* Question */}
            <p className="text-sm font-extrabold text-ink mb-3">{cur.question}</p>
            <div className="flex flex-col gap-2 mb-4">
              {cur.options.map(opt => {
                const isCorrect = opt.key === cur.answer;
                const isChosen = selected === opt.key;
                const showFb = selected !== null;
                return (
                  <button type="button" key={opt.key}
                    onClick={() => selected === null && !saving && !profileMismatch && !simPlaying && choose(opt.key)}
                    disabled={selected !== null || saving || profileMismatch || simPlaying}
                    aria-label={`Elegir: ${opt.label}`}
                    className={`w-full min-h-11 py-3 px-4 rounded-2xl font-extrabold text-sm border-2 transition-all text-left ${
                      showFb
                        ? isCorrect ? "border-ok bg-ok-soft text-ok-ink" : isChosen ? "border-danger bg-danger-soft text-danger-ink" : "border-transparent bg-violet-50 text-ink-3 opacity-60"
                        : "border-line bg-violet-50 text-ink hover:border-violet-400 hover:bg-violet-100"
                    }`}>
                    {showFb && isCorrect ? "✅ " : showFb && isChosen ? "❌ " : ""}{opt.label}
                  </button>
                );
              })}
            </div>
            <div aria-live="polite" role="status" className="sr-only">
              {selected !== null ? (selected === cur.answer ? "¡Respuesta correcta!" : "Respuesta incorrecta.") : ""}
            </div>
            {saving && <p role="status" className="mb-3 text-sm font-bold text-violet-700">Guardando tu práctica…</p>}
            {saveError && <div role="alert" className="mb-3 rounded-xl border border-danger/30 bg-danger-soft p-3 text-sm text-danger-ink"><p>{saveError}</p><button type="button" className="mt-2 min-h-11 font-extrabold underline" onClick={() => selected !== null && void recordAndAdvance(selected, stage)}>Reintentar guardado</button></div>}

            {/* Hint */}
            <button type="button" onClick={() => speakForChild(cur.hint)}
              aria-label="Escuchar pista"
              className="flex items-center gap-1.5 min-h-11 text-xs font-bold text-ink-3 hover:text-violet-700 transition-colors">
              <HelpCircle size={14} aria-hidden /> Pedir pista
            </button>
          </Crd>
        </div>
      )}
    </div>
  );
}


