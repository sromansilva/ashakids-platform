import type { useVozAventuraGame } from "@/modules/padre/presentation/MundoAsha/useVozAventuraGame";
import { VOZ_W } from "@/modules/padre/presentation/MundoAsha/voiceConfig";
import { VOZ_H } from "@/modules/padre/presentation/MundoAsha/voiceConfig";
import { Btn } from "@/shared/presentation/components/common/Btn";
import { Crd } from "@/shared/presentation/components/common/Crd";

type Props = Pick<ReturnType<typeof useVozAventuraGame>, "canvasRef" | "phase" | "inputMode" | "touchHeldRef" | "countdown" | "survivedSecs" | "micPct" | "isSpeaking" | "setP" | "bestTime" | "lastTickRef" | "startCountdown" | "stopMic" | "requestMic" | "startTouchMode">;
export function VozAventuraGameVozAventura({ canvasRef, phase, inputMode, touchHeldRef, countdown, survivedSecs, micPct, isSpeaking, setP, bestTime, lastTickRef, startCountdown, stopMic, requestMic, startTouchMode }: Props) {
return (<div className="flex flex-col h-full gap-2">
      <div className="relative flex-1 rounded-3xl overflow-hidden border-2 border-line" style={{minHeight:260}}>
        <canvas ref={canvasRef} width={VOZ_W} height={VOZ_H} className="w-full h-full block"
          style={{cursor: phase==="playing"&&inputMode==="touch"?"pointer":"default"}}
          onPointerDown={()=>{ if(phase==="playing"&&inputMode==="touch") touchHeldRef.current=true; }}
          onPointerUp={()=>{ touchHeldRef.current=false; }}
          onPointerLeave={()=>{ touchHeldRef.current=false; }}
        />

        {/* Countdown */}
        {phase==="countdown"&&(
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              {countdown>0
                ?<div className="font-display text-8xl font-semibold text-white">{countdown}</div>
                :<div className="font-display text-xl font-semibold text-white px-6 py-3 rounded-2xl bg-violet-600 asha-press asha-press-violet">{inputMode==="touch"?"¡Toca para volar! 👆":"¡Habla para volar! 🎤"}</div>
              }
            </div>
          </div>
        )}

        {/* Playing HUD */}
        {phase==="playing"&&(
          <div className="absolute top-3 left-3 right-3 flex items-start justify-between pointer-events-none">
            <div className="bg-surface/95 border-2 border-line rounded-2xl px-3 py-2 text-center">
              <p className="text-[11px] text-ink-3 font-semibold">Tiempo</p>
              <p className="font-display text-xl font-semibold text-ink">{survivedSecs}<span className="text-xs ml-0.5">s</span></p>
            </div>
            <div className="bg-surface/95 border-2 border-line rounded-2xl px-3 py-2 flex items-center gap-2 pointer-events-auto">
              <div className="flex flex-col items-center gap-0.5">
                <div className="w-20 h-2 rounded-full overflow-hidden bg-surface-2 border border-line">
                  <div className={`h-full rounded-full transition-all duration-75 ${isSpeaking ? "bg-violet-600" : "bg-ink-4"}`} style={{width:`${micPct}%`}} />
                </div>
                <p className={`text-[10px] font-bold ${isSpeaking ? "text-violet-700" : "text-ink-3"}`}>
                  {inputMode==="touch"?(isSpeaking?"👆 Presionando":"👆 Suelta para bajar"):(isSpeaking?"🎤 Voz detectada":"🤫 Silencio")}
                </p>
              </div>
              <button onClick={()=>setP("paused")} className="ml-1 min-w-11 min-h-11 rounded-xl flex items-center justify-center text-xs bg-surface-2 border border-line text-ink-2 hover:bg-violet-50 cursor-pointer">⏸</button>
            </div>
            <div className="bg-surface/95 border-2 border-line rounded-2xl px-3 py-2 text-center">
              <p className="text-[11px] text-ink-3 font-semibold">Récord</p>
              <p className="font-display text-xl font-semibold text-teal-700">{bestTime}<span className="text-xs ml-0.5">s</span></p>
            </div>
          </div>
        )}

        {/* Pause overlay */}
        {phase==="paused"&&(
          <div className="absolute inset-0 flex items-center justify-center bg-ink/45">
            <Crd className="p-6 w-64 text-center">
              <p className="font-display text-xl font-semibold text-ink mb-1">Juego en pausa</p>
              <p className="text-ink-3 text-sm mb-4">Tiempo: {survivedSecs}s</p>
              <div className="flex flex-col gap-2.5">
                <Btn variant="teal" className="w-full" onClick={()=>{lastTickRef.current=Date.now();setP("playing");}}>▶ Continuar</Btn>
                <Btn variant="outline" className="w-full" onClick={startCountdown}>🔄 Reiniciar</Btn>
                <Btn variant="danger" className="w-full" onClick={()=>{stopMic();setP("pre");}}>Salir</Btn>
              </div>
            </Crd>
          </div>
        )}

        {/* Pre-game overlay */}
        {(["pre","requesting","allowed","blocked","calibrating","noisy"] as (typeof phase)[]).includes(phase)&&(
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <Crd className="p-5 w-full max-w-xs">
              {phase==="pre"&&(
                <>
                  <div className="text-center mb-3">
                    <h2 className="font-display text-2xl font-semibold text-ink">Voz Aventura</h2>
                    <p className="text-ink-2 text-sm font-semibold">¡Usa tu voz para volar!</p>
                  </div>
                  <div className="bg-violet-50 rounded-2xl p-3 mb-3 text-center border border-violet-200">
                    <p className="text-violet-800 text-sm font-bold">Habla para subir · Silencio para bajar</p>
                  </div>
                  <div className="flex items-start gap-2 mb-3 text-xs text-ink-2 p-2.5 rounded-2xl bg-surface-2 border border-line">
                    <span className="mt-0.5">🔒</span>
                    <p>El micrófono se utiliza únicamente mientras juegas. No se guarda ni se reproduce tu voz.</p>
                  </div>
                  <div className="flex items-center justify-between mb-4 text-sm">
                    <span className="text-ink-2 font-semibold">Mejor tiempo:</span>
                    <span className="font-extrabold text-teal-700">{bestTime}s · Mateo</span>
                  </div>
                  <Btn variant="teal" size="lg" className="w-full mb-2.5" onClick={requestMic}>🎤 Preparar micrófono</Btn>
                  <Btn variant="outline" className="w-full" onClick={startTouchMode}>👆 Jugar tocando la pantalla</Btn>
                </>
              )}
              {phase==="requesting"&&(
                <div className="text-center py-2">
                  <div className="text-4xl mb-3">🎤</div>
                  <p className="font-extrabold text-ink mb-1">Solicitando permiso...</p>
                  <p className="text-xs text-ink-3 mb-3">Acepta el permiso del micrófono en tu navegador</p>
                  <Btn variant="outline" size="sm" onClick={startTouchMode}>Saltar y jugar con toque</Btn>
                </div>
              )}
              {phase==="calibrating"&&(
                <div className="text-center py-2">
                  <div className="text-4xl mb-3">🔊</div>
                  <p className="font-extrabold text-ink mb-1">Calibrando sonido...</p>
                  <p className="text-xs text-ink-3 mb-3">Guarda silencio un momento</p>
                  <div className="w-full h-2 rounded-full bg-surface-2 border border-line overflow-hidden">
                    <div className="h-full rounded-full bg-violet-500" style={{width:"65%"}} />
                  </div>
                </div>
              )}
              {phase==="noisy"&&(
                <div className="text-center py-2">
                  <div className="text-4xl mb-3">📢</div>
                  <p className="font-extrabold text-ink mb-1">Entorno demasiado ruidoso</p>
                  <p className="text-xs text-ink-3 mb-3">Intenta jugar en un lugar más tranquilo, o usa el modo táctil.</p>
                  <div className="flex flex-col gap-2">
                    <Btn variant="teal" className="w-full" onClick={requestMic}>Intentar nuevamente</Btn>
                    <Btn variant="outline" className="w-full" onClick={startTouchMode}>👆 Jugar con toque / teclado</Btn>
                    <Btn variant="ghost" size="sm" className="w-full" onClick={()=>setP("pre")}>Volver</Btn>
                  </div>
                </div>
              )}
              {phase==="blocked"&&(
                <div className="text-center py-2">
                  <div className="text-4xl mb-3">🎤</div>
                  <p className="font-extrabold text-ink mb-1">Micrófono no disponible</p>
                  <p className="text-xs text-ink-3 mb-3">No fue posible acceder al micrófono. Puedes igualmente jugar tocando la pantalla o con las teclas ↑ / Espacio.</p>
                  <div className="flex flex-col gap-2">
                    <Btn variant="teal" className="w-full" onClick={startTouchMode}>👆 Jugar con toque / teclado</Btn>
                    <Btn variant="outline" className="w-full" onClick={requestMic}>Intentar micrófono de nuevo</Btn>
                    <Btn variant="ghost" size="sm" className="w-full" onClick={()=>setP("pre")}>Volver</Btn>
                  </div>
                </div>
              )}
              {phase==="allowed"&&(
                <div className="text-center py-2">
                  <div className="text-4xl mb-2">✅</div>
                  <p className="font-extrabold text-ink mb-1">¡Micrófono listo!</p>
                  <p className="text-xs text-ink-3 mb-3">Di una palabra para confirmar que te escuchamos</p>
                  <div className="w-full h-3 rounded-full bg-surface-2 border border-line overflow-hidden mb-2">
                    <div className={`h-full rounded-full transition-all duration-100 ${isSpeaking ? "bg-violet-600" : "bg-ink-4"}`} style={{width:`${micPct}%`}} />
                  </div>
                  <p className={`text-xs font-bold mb-4 ${isSpeaking ? "text-violet-700" : "text-ink-3"}`}>{isSpeaking?"✓ Voz detectada":"Habla ahora..."}</p>
                  <Btn variant="teal" size="lg" className="w-full" onClick={startCountdown}>
                    🚀 Comenzar aventura
                  </Btn>
                </div>
              )}
            </Crd>
          </div>
        )}
      </div>
    </div>);
}
