import { useState } from "react";
import { ChevronLeft, Mic, Volume2, Pause, Play, HelpCircle, Flag } from "lucide-react";
import { View } from "@/shared/domain/types/navigation";
import { Crd } from "@/shared/presentation/components/common/Crd";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Bdg } from "@/shared/presentation/components/common/Bdg";
import { speakForChild } from "@/modules/padre/presentation/Sessions/speakForChild";
import { ExitConfirmModal } from "@/modules/padre/presentation/GamesShared";

export function MundoAshaCuentos({ go }: { go: (v: View) => void }) {
  type Phase = "pre" | "playing" | "paused" | "exit-confirm" | "done";
  const [phase, setPhase] = useState<Phase>("pre");
  const [inputMode, setInputMode] = useState<"manual" | "mic">("manual");
  const [scene, setScene] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [startTime, setStartTime] = useState(Date.now());
  const [micSim, setMicSim] = useState<"idle" | "listening" | "done">("idle");
  const [isRepeat, setIsRepeat] = useState(false);
  const starsEarned = 15;
  const [showAbandonConfirm, setShowAbandonConfirm] = useState(false);

  const scenes = [
    {
      art: "🌳🌙", title: "El Bosque Mágico",
      text: "Asha llegó al gran Bosque Mágico al atardecer. Estaba oscureciendo y necesitaba un lugar para descansar. ¿Qué eligió para protegerse?",
      options: [
        { label: "🌳 Árbol hueco", key: "arbol" },
        { label: "💧 Orilla del charco", key: "charco" },
        { label: "🌿 Pastizal abierto", key: "pastizal" },
      ],
      therapistSuggested: 0,
      keyword: "árbol",
    },
    {
      art: "🦔✨", title: "El Encuentro",
      text: "Dentro del árbol hueco, Asha escuchó un ruidito suave. Era un animal amistoso que quería ayudar a encontrar el camino. ¿Quién era?",
      options: [
        { label: "🐦 Un pájaro cantor", key: "pajaro" },
        { label: "🦔 Un erizito", key: "erizo" },
        { label: "🐸 Una ranita", key: "rana" },
      ],
      therapistSuggested: 1,
      keyword: "erizito",
    },
    {
      art: "⭐🏠", title: "La Solución",
      text: "El erizito conocía el bosque muy bien. Juntos decidieron encontrar el camino de vuelta a casa. ¿Cómo lo lograron?",
      options: [
        { label: "⭐ Siguiendo las estrellas", key: "estrellas" },
        { label: "🍃 Comiendo hojas del camino", key: "hojas" },
        { label: "💤 Esperando hasta el amanecer", key: "esperar" },
      ],
      therapistSuggested: 0,
      keyword: "estrellas",
    },
  ];

  const current = scenes[scene];
  const performanceFeedback = correctAnswers === scenes.length
    ? "¡Excelente explorador! Comprendiste muy bien la historia y encontraste las respuestas correctas."
    : correctAnswers > 0
      ? "¡Buen recorrido por el bosque! Sigue observando las pistas y vuelve a intentarlo cuando quieras."
      : "¡Buen intento! Cada cuento te ayuda a descubrir nuevas palabras. Puedes volver a leerlo con calma.";

  const startGame = (mode: "manual" | "mic") => {
    setInputMode(mode);
    setPhase("playing");
    setStartTime(Date.now());
    setScene(0);
    setAttempts(0);
    setCorrectAnswers(0);
    setHintsUsed(0);
    speakForChild(scenes[0].text);
  };

  const choose = (optKey: string) => {
    const isCorrect = current.options.findIndex(option => option.key === optKey) === current.therapistSuggested;
    setAttempts(a => a + 1);
    if (isCorrect) setCorrectAnswers(count => count + 1);
    if (scene < scenes.length - 1) {
      setScene(s => s + 1);
      setTimeout(() => speakForChild(scenes[scene + 1].text), 300);
    } else {
      setPhase("done");
    }
  };

  const simulateMic = () => {
    setMicSim("listening");
    setTimeout(() => {
      setMicSim("done");
      setTimeout(() => {
        setMicSim("idle");
        choose(current.options[current.therapistSuggested].key);
      }, 800);
    }, 2000);
  };

  const elapsedSec = Math.round((Date.now() - startTime) / 1000);

  // PRE-GAME
  if (phase === "pre") return (
    <div className="min-h-screen bg-canvas">
      <div className="relative overflow-hidden px-4 sm:px-8 pt-8 pb-6 bg-ok-ink rounded-b-[32px]">
        <button onClick={() => go("mundo-asha")} className="min-h-11 flex items-center gap-1.5 text-sm font-bold text-ok-soft hover:text-white mb-4 transition-colors cursor-pointer">
          <ChevronLeft size={16} /> Mapa del Mundo
        </button>
        <div className="flex items-center gap-5 max-w-2xl mx-auto">
          <span className="text-6xl sm:text-7xl">🌳</span>
          <div>
            <p className="text-sm font-bold text-ok-soft mb-1">Mundo 1</p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white">Bosque de los Cuentos</h1>
            <div className="flex gap-2 mt-2 flex-wrap">
              <Bdg color="teal">✓ Asignada por terapeuta</Bdg>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/20 text-white">⏱ ~5 min</span>
            </div>
          </div>
        </div>
      </div>
      <div className="max-w-xl mx-auto px-4 py-8 flex flex-col gap-4">
        <Crd className="p-6">
          <h2 className="font-display font-semibold text-ink text-xl mb-2">Objetivo informado por el terapeuta</h2>
          <p className="text-base text-ink-2 font-medium leading-relaxed max-w-prose mb-4">
            Practicar secuencias narrativas y vocabulario en contexto de historia. El niño elige opciones para completar una historia de 3 escenas.
          </p>
          <div className="flex flex-col gap-2 mb-4">
            {[
              { icon: "🎭", label: "3 escenas · elegir imágenes o palabras" },
              { icon: "⏱", label: "Duración estimada: 5 minutos" },
              { icon: "🎤", label: "Disponible con micrófono o con botones" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-ink-2 font-medium">
                <span>{item.icon}</span><span>{item.label}</span>
              </div>
            ))}
          </div>
          <div className="rounded-2xl p-3.5 bg-warn-soft border border-warn/40">
            <p className="text-xs font-bold text-warn-ink leading-relaxed">
              🔒 Privacidad: En esta demo no se graba audio real. La simulación de voz no almacena grabaciones reproducibles. El consentimiento para procesamiento de voz es opcional y separado del consentimiento de uso de la plataforma.
            </p>
          </div>
        </Crd>
        <div className="flex flex-col sm:flex-row gap-3">
          <Btn variant="teal" size="lg" className="flex-1" onClick={() => startGame("mic")}>
            <Mic size={16} /> Iniciar con micrófono
          </Btn>
          <Btn variant="outline" size="lg" className="flex-1" onClick={() => startGame("manual")}>
            <Flag size={16} /> Continuar sin micrófono
          </Btn>
        </div>
      </div>
    </div>
  );

  // EXIT CONFIRM
  if (phase === "exit-confirm") return (
    <div className="min-h-screen bg-canvas">
      <ExitConfirmModal onStay={() => setPhase("playing")} onExit={() => go("mundo-asha")} />
    </div>
  );

  // DONE
  if (phase === "done") return (
    <div className="min-h-screen bg-canvas">
      <div className="max-w-xl mx-auto py-8 px-4">
        <Crd className="overflow-hidden">
          {/* Encabezado */}
          <div className="text-center px-6 pt-6 pb-5 bg-violet-600">
            <div className="text-5xl mb-2">🎉</div>
            <h2 className="font-display text-2xl font-semibold text-white mb-1">¡Actividad completada!</h2>
            <p className="text-white/95 font-bold text-sm">El osito viajero</p>
            <p className="text-violet-100 text-xs">Bosque de los Cuentos</p>
          </div>

          {/* Stars reward */}
          <div className={`text-center py-4 mx-6 mt-4 rounded-2xl ${isRepeat ? "bg-surface-2 border-2 border-line" : "bg-warn-soft border-2 border-warn/40"}`}>
            {isRepeat ? (
              <>
                <p className="font-display text-2xl font-semibold text-ink-3">+0 ⭐</p>
                <p className="text-xs font-bold text-ink-2 mt-1">Recompensa obtenida anteriormente</p>
                <p className="text-xs text-ink-3 mt-1">Tu nuevo resultado sí quedó registrado</p>
              </>
            ) : (
              <>
                <div className="text-4xl mb-1">⭐</div>
                <p className="font-display text-3xl font-semibold text-warn-ink">+{starsEarned} estrellas</p>
                <p className="text-xs font-bold text-warn-ink mt-1">¡Primera finalización completada!</p>
              </>
            )}
          </div>

          {/* Stats cards */}
          <div className="px-6 mt-4">
            <p className="text-xs font-extrabold text-ink-3 mb-2">Tu participación</p>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { icon: "📝", label: "Escenas", val: `${scenes.length} de ${scenes.length}` },
                { icon: "✅", label: "Correctas", val: `${correctAnswers} de ${scenes.length}` },
                { icon: "❌", label: "Errores", val: String(Math.max(0, attempts - correctAnswers)) },
                { icon: "⏱️", label: "Duración", val: `${Math.floor(Math.max(1, elapsedSec) / 60)}:${String(Math.max(1, elapsedSec) % 60).padStart(2, "0")} min` },
              ].map(s => (
                <Crd key={s.label} className="p-3 text-center">
                  <p className="text-xl mb-0.5">{s.icon}</p>
                  <p className="font-display text-lg font-semibold text-ink">{s.val}</p>
                  <p className="text-xs text-ink-3 font-medium">{s.label}</p>
                </Crd>
              ))}
            </div>
            {/* Best result */}
            <div className="mt-2.5 rounded-2xl p-3 border-2 border-line bg-surface flex justify-between items-center">
              <span className="text-xs font-bold text-ink-2">Mejor resultado</span>
              <span className="text-sm font-extrabold text-ok-ink">{Math.round((correctAnswers / scenes.length) * 100)}% ⭐</span>
            </div>
          </div>

          {/* Feedback message by world + performance */}
          <div className="px-6 mt-4">
            <div className="rounded-2xl p-4 bg-violet-50 border border-violet-200">
              <p className="text-sm font-bold text-violet-800 leading-relaxed">
                {performanceFeedback}
              </p>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="px-6 mt-3">
            <div className="rounded-2xl p-2.5 bg-orange-50 border border-orange-200">
              <p className="text-xs text-orange-800 text-center">Este resumen refleja tu participación, no un resultado clínico. El análisis del avance corresponde únicamente al terapeuta.</p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="px-6 mt-4 pb-6 space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
              <Btn variant="primary" className="w-full" onClick={() => { setIsRepeat(true); setPhase("pre"); setScene(0); setAttempts(0); setCorrectAnswers(0); setHintsUsed(0); }}>
                Volver a jugar
              </Btn>
              <Btn variant="outline" className="w-full" onClick={() => go("mundo-asha")}>
                Elegir otra
              </Btn>
            </div>
            <Btn variant="ghost" className="w-full" onClick={() => go("mundo-asha")}>
              Volver a Mi mundo
            </Btn>
          </div>
        </Crd>
      </div>
    </div>
  );

  // PLAYING / PAUSED
  return (
    <div className="min-h-screen bg-canvas">
      {showAbandonConfirm && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" />
          <Crd className="relative w-full max-w-sm p-6 text-center">
            <div className="text-4xl mb-3">🎮</div>
            <h3 className="font-display font-semibold text-ink text-xl mb-2">¿Quieres salir de la actividad?</h3>
            <p className="text-sm text-ink-2 leading-relaxed mb-5">
              Guardaremos tu avance para que puedas continuar después.
            </p>
            <div className="space-y-2.5">
              <Btn variant="primary" className="w-full" onClick={() => setShowAbandonConfirm(false)}>
                Seguir jugando
              </Btn>
              <Btn variant="outline" className="w-full" onClick={() => { setShowAbandonConfirm(false); go("mundo-asha"); }}>
                Salir y guardar
              </Btn>
            </div>
          </Crd>
        </div>
      )}
      {/* Header */}
      <div className="relative overflow-hidden px-4 sm:px-8 pt-5 pb-4 bg-ok-ink">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <button onClick={() => setShowAbandonConfirm(true)}
            aria-label="Salir de la actividad" title="Salir de la actividad"
            className="min-h-11 flex items-center gap-1.5 text-sm font-bold text-ok-soft hover:text-white transition-colors cursor-pointer">
            <ChevronLeft size={16} /> Salir
          </button>
          <div className="flex items-center gap-2">
            {scenes.map((_, i) => (
              <div key={i} className={`w-2.5 h-2.5 rounded-full ${i < scene ? "bg-white" : i === scene ? "bg-ok-soft" : "bg-white/30"}`} />
            ))}
            <span className="text-xs font-bold text-ok-soft ml-1">Escena {scene + 1}/{scenes.length}</span>
          </div>
          <button
            onClick={() => { if (phase === "playing") setPhase("paused"); else setPhase("playing"); }}
            aria-label={phase === "playing" ? "Pausar actividad" : "Reanudar actividad"}
            title={phase === "playing" ? "Pausar actividad" : "Reanudar actividad"}
            className="min-w-11 min-h-11 flex items-center justify-center p-2 rounded-xl text-ok-soft hover:text-white transition-colors cursor-pointer">
            {phase === "paused" ? <Play size={18} /> : <Pause size={18} />}
          </button>
        </div>
      </div>

      {phase === "paused" && (
        <div className="max-w-xl mx-auto px-4 py-8 text-center">
          <div className="text-5xl mb-4">⏸</div>
          <h3 className="font-display font-semibold text-ink text-2xl mb-2">Actividad pausada</h3>
          <p className="text-sm text-ink-2 font-medium mb-5">Cuando estés listo, continúa desde donde lo dejaste.</p>
          <div className="flex gap-3 justify-center">
            <Btn variant="teal" onClick={() => setPhase("playing")}>
              <Play size={15} /> Continuar
            </Btn>
            <Btn variant="outline" onClick={() => go("mundo-asha")}>
              Salir
            </Btn>
          </div>
        </div>
      )}

      {phase === "playing" && (
        <div className="max-w-2xl mx-auto px-4 py-6">
          <Crd className="p-6 sm:p-8 mb-4">
            <div className="text-center mb-5">
              <div className="text-6xl mb-3">{current.art}</div>
              <h3 className="font-display font-semibold text-ink text-2xl mb-3">{current.title}</h3>
              <p className="text-[18px] text-ink-2 font-medium leading-relaxed max-w-prose mx-auto">{current.text}</p>
            </div>
            <Btn variant="outline" size="sm" onClick={() => speakForChild(current.text)}
              aria-label="Escuchar consigna en voz alta" title="Escuchar consigna en voz alta"
              className="w-full mb-5 text-ok-ink">
              <Volume2 size={14} /> Escuchar consigna
            </Btn>
            <p className="text-xs font-extrabold text-ink-3 mb-2.5">Elige una opción:</p>
            <div className="flex flex-col gap-2.5">
              {current.options.map((opt) => (
                <button key={opt.key} onClick={() => choose(opt.key)}
                  className="w-full min-h-12 py-3.5 px-4 rounded-2xl font-extrabold text-base text-left border-2 border-line-strong hover:border-ok/60 hover:bg-ok-soft transition-colors bg-violet-50 text-ink asha-press asha-press-light cursor-pointer">
                  {opt.label}
                </button>
              ))}
            </div>
            {inputMode === "mic" && (
              <div className="mt-5">
                <p className="text-xs text-ink-3 font-medium text-center mb-2">— o responde con voz —</p>
                <Btn variant={micSim === "listening" ? "danger" : "teal"} size="lg" onClick={simulateMic} disabled={micSim !== "idle"}
                  aria-label={micSim === "listening" ? "Escuchando respuesta de voz…" : "Responder con voz (simulado)"}
                  title="Simulación de voz · No se graba audio real"
                  className="w-full">
                  <Mic size={15} />
                  {micSim === "idle" ? "Responder con voz (simulado)" : micSim === "listening" ? "Escuchando…" : "Voz detectada ✓"}
                </Btn>
                {micSim === "listening" && (
                  <p className="text-xs text-center font-medium text-ink-3 mt-1.5">En esta demo no se graba audio real.</p>
                )}
              </div>
            )}
          </Crd>
          <button onClick={() => { setHintsUsed(h => h + 1); speakForChild(`Pista: la palabra clave es ${current.keyword}.`); }}
            aria-label={`Pedir pista. ${hintsUsed} pistas usadas hasta ahora`}
            title="Pedir pista de la escena actual"
            className="min-h-11 flex items-center gap-1.5 text-xs font-bold text-ink-3 hover:text-ink transition-colors cursor-pointer">
            <HelpCircle size={13} /> Pedir pista ({hintsUsed} usadas)
          </button>
        </div>
      )}
    </div>
  );
}
