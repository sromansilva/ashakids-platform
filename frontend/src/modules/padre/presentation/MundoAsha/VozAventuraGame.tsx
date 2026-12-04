import { useVozAventuraGame } from "@/modules/padre/presentation/MundoAsha/useVozAventuraGame";
import { VozAventuraGameVozAventura } from "@/modules/padre/presentation/MundoAsha/VozAventuraGameVozAventura";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";


export function VozAventuraGame() {
const { canvasRef, lastTickRef, isFirstRef, touchHeldRef, phase, countdown, survivedSecs, bestTime, attemptNum, isSpeaking, micPct, lastResult, inputMode, stopMic, setP, requestMic, startCountdown, startTouchMode, getFeedback } = useVozAventuraGame();
if(phase==="done"&&lastResult){
    const stars=isFirstRef.current?15:0;
    if(isFirstRef.current) isFirstRef.current=false;
    const diff=lastResult.survived-lastResult.prevBest;
    return(
      <div className="flex flex-col h-full overflow-y-auto">
        <Crd tone="teal" className="flex-1 rounded-[32px] p-5">
          <div className="text-center mb-4">
            <div className="text-5xl mb-2">🦋</div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">¡Buen intento!</h2>
            <p className="text-ink-3 font-semibold text-sm">Tu aventura duró {lastResult.survived} segundo{lastResult.survived!==1?"s":""}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <Crd className="p-4 text-center">
              <p className="text-xs text-ink-3 font-semibold mb-1">Tiempo</p>
              <p className="font-display text-3xl font-semibold text-violet-600">{lastResult.survived}<span className="text-base ml-1">s</span></p>
            </Crd>
            <Crd className="p-4 text-center">
              <p className="text-xs text-ink-3 font-semibold mb-1">Mejor tiempo</p>
              <p className="font-display text-3xl font-semibold text-teal-700">{Math.max(lastResult.survived,lastResult.prevBest)}<span className="text-base ml-1">s</span></p>
            </Crd>
          </div>
          {lastResult.isRecord&&(
            <div className="bg-warn-soft border-2 border-warn/40 rounded-2xl p-3 mb-3 text-center">
              <p className="text-warn-ink font-extrabold text-sm">🏆 ¡Nuevo récord! Superaste tu mejor tiempo por {diff} segundo{diff!==1?"s":""}</p>
            </div>
          )}
          {stars>0?(
            <div className="bg-violet-50 border-2 border-violet-200 rounded-2xl p-3 mb-3 text-center">
              <p className="text-violet-800 font-extrabold text-sm">⭐ +{stars} estrellas ganadas</p>
            </div>
          ):(
            <div className="bg-surface-2 border-2 border-line rounded-2xl p-3 mb-3 text-center">
              <p className="text-ink-3 text-xs font-semibold">+0 estrellas · Ya recibiste la recompensa de esta actividad. Tu nuevo tiempo sí quedó registrado.</p>
            </div>
          )}
          <Crd className="p-3 mb-3">
            <p className="text-ink font-semibold text-sm text-center">{getFeedback(lastResult.survived)}</p>
          </Crd>
          <div className="flex items-center justify-between text-xs text-ink-3 font-medium mb-4">
            <span>Intento #{attemptNum}</span><span>Mateo · Voz Aventura · Laboratorio de Juegos</span>
          </div>
          <div className="flex flex-col gap-2.5">
            <Btn variant="teal" size="lg" className="w-full" onClick={startCountdown}>🔄 Jugar de nuevo</Btn>
            <Btn variant="outline" className="w-full" onClick={()=>setP("pre")}>Volver al Laboratorio</Btn>
          </div>
        </Crd>
      </div>
    );
  }

  return(
    <VozAventuraGameVozAventura canvasRef={canvasRef} phase={phase} inputMode={inputMode} touchHeldRef={touchHeldRef} countdown={countdown} survivedSecs={survivedSecs} micPct={micPct} isSpeaking={isSpeaking} setP={setP} bestTime={bestTime} lastTickRef={lastTickRef} startCountdown={startCountdown} stopMic={stopMic} requestMic={requestMic} startTouchMode={startTouchMode} />
  );

}
