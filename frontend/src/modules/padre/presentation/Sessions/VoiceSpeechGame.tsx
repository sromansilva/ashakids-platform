import { FamilyGameNotice } from './FamilyGameNotice';
import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, Square, RefreshCw, Volume2, ArrowLeft, CheckCircle2, AlertCircle, Sparkles, Loader2 } from 'lucide-react';
import { Btn } from '@/shared/presentation/components/common/Btn';
import { voiceService, type TranscripcionRespuesta, type ComparacionResultado } from '@/modules/mundo_asha/infrastructure/voiceService';
import { speakForChild } from './speakForChild';
import { clinicaService } from '@/modules/clinica/infrastructure/clinicalService';

import type { GameProgress } from '@/modules/mundo_asha/infrastructure/learningGames';

export type VoiceGameState = 'ready' | 'requesting' | 'recording' | 'processing' | 'transcribed' | 'empty' | 'error' | 'blocked';

interface VoiceSpeechGameProps {
  targetPhrase?: string;
  levelNumber?: number;
  patientId?: number;
  onSaved?: (progress: GameProgress) => void;
  onCompleted?: () => void;
  onExit?: () => void;
}

export function VoiceSpeechGame({
  targetPhrase = 'El perro corre',
  levelNumber = 1,
  patientId,
  onSaved,
  onCompleted,
  onExit,
}: VoiceSpeechGameProps) {
  const [state, setState] = useState<VoiceGameState>('ready');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [transcription, setTranscription] = useState<TranscripcionRespuesta | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [helps, setHelps] = useState(0);
  const [savedNotice, setSavedNotice] = useState<{ id_intento?: number; xp: number } | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  const cleanupStream = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.onstop = null;
      recorderRef.current.ondataavailable = null;
      try { recorderRef.current.stop(); } catch { /* Inactivo */ }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    chunksRef.current = [];
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      cleanupStream();
    };
  }, [cleanupStream]);

  const getSupportedMimeType = (): string => {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg'];
    return candidates.find(cand => MediaRecorder.isTypeSupported(cand)) || '';
  };

  const startRecording = async () => {
    setErrorMessage('');
    setTranscription(null);
    setSavedNotice(null);
    setState('requesting');

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setState('blocked');
        setErrorMessage('Tu navegador no permite acceso al micrófono.');
        return;
      }

      if (!Number.isInteger(patientId) || !patientId || patientId <= 0) {
        setState('blocked');
        setErrorMessage('Selecciona el perfil del niño y confirma su consentimiento antes de usar el micrófono.');
        return;
      }
      let consent;
      try {
        consent = await clinicaService.getConsent(patientId);
      } catch {
        if (isMountedRef.current) {
          setState('blocked');
          setErrorMessage('No pudimos verificar el consentimiento. Comprueba la conexión antes de usar el micrófono.');
        }
        return;
      }
      if (!isMountedRef.current) return;
      if (consent.consentido !== true) {
        setState('blocked');
        setErrorMessage('El tutor debe autorizar el reconocimiento de voz para este niño antes de grabar.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      if (!isMountedRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }

      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = getSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;

      recorder.ondataavailable = event => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        if (!isMountedRef.current) { chunksRef.current = []; return; }
        const mime = recorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type: mime });
        chunksRef.current = [];

        // Si es demasiado pequeño (< 500 bytes), considerar vacío
        if (audioBlob.size < 500) {
          setState('empty');
          setErrorMessage('La grabación fue muy breve o no capturó sonido.');
          return;
        }

        // Procesar en backend con Wav2Vec y persistir intento si hay contexto de paciente
        setState('processing');
        try {
          const claveIntento = crypto.randomUUID();
          const resultado = await voiceService.transcribe(audioBlob, {
            targetPhrase,
            patientId,
            level: levelNumber,
            claveIntento,
            duracionSegundos: Math.max(1, elapsedSeconds),
            ayudasUsadas: helps,
          });
          if (!isMountedRef.current) return;

          setTranscription(resultado);
          if (resultado.estado === 'AUDIO_VACIO' || resultado.estado === 'AUDIO_CORTO') {
            setState('empty');
            setErrorMessage(resultado.mensaje || 'No detectamos palabras claras.');
          } else if (resultado.estado === 'OK') {
            setState('transcribed');
            if (resultado.guardado && resultado.resumen) {
              setSavedNotice({
                id_intento: resultado.id_intento,
                xp: resultado.experiencia_otorgada ?? 0,
              });
              onSaved?.(resultado.resumen);
            }
            if (resultado.comparacion?.es_coincidente && onCompleted) {
              onCompleted();
            }
          } else {
            setState('error');
            setErrorMessage(resultado.mensaje || 'Hubo un inconveniente al procesar el audio.');
          }
        } catch (err) {
          if (!isMountedRef.current) return;
          setState('error');
          setErrorMessage(
            err instanceof Error ? err.message : 'No se pudo conectar con el servicio de transcripción.'
          );
        } finally {
          chunksRef.current = [];
        }
      };

      recorder.start(250); // Emitir chunks cada 250ms
      setState('recording');
      setElapsedSeconds(0);

      timerRef.current = window.setInterval(() => {
        setElapsedSeconds(sec => {
          // Límite de seguridad: máximo 20 segundos de grabación infantil
          if (sec >= 19) {
            stopRecording();
            return 20;
          }
          return sec + 1;
        });
      }, 1000);
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      setState('blocked');
      const isDenied = err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setErrorMessage(
        isDenied
          ? 'Permiso de micrófono denegado. Permite el acceso al micrófono en tu navegador para continuar.'
          : 'No se pudo acceder al micrófono del dispositivo.'
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const handleListenPrompt = () => {
    setHelps(h => h + 1);
    speakForChild(targetPhrase);
  };

  const handleRetry = () => {
    cleanupStream();
    setTranscription(null);
    setErrorMessage('');
    setElapsedSeconds(0);
    setSavedNotice(null);
    setState('ready');
  };

  const comp: ComparacionResultado | undefined = transcription?.comparacion;

  return (
    <div className="asha-card space-y-6 max-w-xl mx-auto p-4 sm:p-6" aria-live="polite">
      {/* Encabezado y navegación */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
        {onExit && (
          <Btn variant="ghost" size="md" onClick={onExit}>
            <ArrowLeft size={16} /> Volver a los niveles
          </Btn>
        )}
        <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-teal-100 text-teal-800">
          Nivel {levelNumber} · El Estudio de la Voz
        </span>
      </div>

      {/* Frase objetivo a pronunciar */}
      <div className="text-center space-y-3 py-2">
        <p className="text-sm text-ink-2 font-semibold">Pronuncia la siguiente frase en voz alta:</p>
        <div className="p-5 rounded-3xl bg-violet-50 border-2 border-violet-200 inline-block w-full">
          <p className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-wide" data-testid="target-phrase">
            «{targetPhrase}»
          </p>
        </div>
        <div>
          <Btn variant="outline" size="md" onClick={handleListenPrompt} title="Escuchar pronunciación guiada">
            <Volume2 size={16} className="text-teal-600" /> Escuchar frase modelo
          </Btn>
        </div>
      </div>

      {/* Panel interactivo según estado */}
      <div className="flex flex-col items-center justify-center p-6 rounded-3xl bg-surface-2 border-2 border-line min-h-[210px] text-center space-y-4">
        {/* ESTADO: LISTO */}
        {state === 'ready' && (
          <>
            <FamilyGameNotice transcriptRetention/>
            <p className="text-sm text-ink-2 font-medium">
              Cuando estés listo, presiona el botón para comenzar a hablar.
            </p>
            <button
              type="button"
              onClick={startRecording}
              className="group relative flex items-center justify-center w-20 h-20 rounded-full bg-teal-500 hover:bg-teal-600 text-white asha-press asha-press-teal focus:outline-none focus-visible:ring-4 focus-visible:ring-teal-200 cursor-pointer"
              aria-label="Iniciar grabación de voz"
              data-testid="record-btn"
            >
              <Mic size={36} className="transition-transform group-hover:scale-110" />
            </button>
            <p className="text-xs text-ink-3 max-w-prose">Antes de abrir el micrófono se comprobará el consentimiento vigente del tutor para este niño. El audio no se guarda y la transcripción del juego puede guardarse con el intento hasta 30 días; luego se elimina mientras el progreso y las estrellas permanecen. La transcripción sirve solo para la actividad y no evalúa pronunciación.</p>
          </>
        )}

        {/* ESTADO: SOLICITANDO PERMISO */}
        {state === 'requesting' && (
          <>
            <Loader2 size={36} className="text-teal-600 animate-spin" />
            <p className="text-sm font-bold text-ink">Activando micrófono…</p>
            <p className="text-xs text-ink-2">Por favor, concede el permiso en tu navegador si te lo solicita.</p>
          </>
        )}

        {/* ESTADO: GRABANDO */}
        {state === 'recording' && (
          <>
            <div className="relative flex items-center justify-center">
              <span className="absolute w-24 h-24 rounded-full bg-danger/30 animate-ping" />
              <button
                type="button"
                onClick={stopRecording}
                className="relative z-10 flex items-center justify-center w-20 h-20 rounded-full bg-danger hover:bg-danger-ink text-white asha-press asha-press-danger focus:outline-none focus-visible:ring-4 focus-visible:ring-danger-soft cursor-pointer"
                aria-label="Detener grabación"
                data-testid="stop-btn"
              >
                <Square size={30} fill="currentColor" />
              </button>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-danger-ink animate-pulse flex items-center justify-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-danger" /> Grabando tu voz ({elapsedSeconds}s)
              </p>
              <p className="text-xs text-ink-2">Presiona el botón rojo cuando hayas terminado de decir la frase.</p>
            </div>
          </>
        )}

        {/* ESTADO: PROCESANDO */}
        {state === 'processing' && (
          <>
            <Loader2 size={40} className="text-violet-600 animate-spin" />
            <p className="text-base font-bold text-ink" role="status">
              Transcribiendo el audio…
            </p>
            <p className="text-xs text-ink-2">Un momento, estamos preparando el texto reconocido.</p>
          </>
        )}

        {/* ESTADO: TRANSCRITO / RESULTADO */}
        {state === 'transcribed' && transcription && (
          <div className="w-full space-y-4 text-left" data-testid="transcription-result">
            {/* Mensaje motivacional infantil */}
            <div className={`p-4 rounded-2xl border-2 flex items-start gap-3 ${
              comp?.es_coincidente
                ? 'bg-ok-soft border-ok/30 text-ok-ink'
                : 'bg-warn-soft border-warn/30 text-warn-ink'
            }`}>
              {comp?.es_coincidente ? (
                <Sparkles size={24} className="text-ok-ink shrink-0 mt-0.5" />
              ) : (
                <AlertCircle size={24} className="text-warn-ink shrink-0 mt-0.5" />
              )}
              <div>
                <h4 className="font-display font-semibold text-base">
                  {comp?.es_coincidente
                    ? '¡Coinciden las palabras! 🎉'
                    : 'Puedes revisar el texto reconocido ✨'}
                </h4>
                <p className="text-xs mt-1">
                  {comp?.es_coincidente
                    ? 'El texto transcrito incluye las palabras de la actividad.'
                    : 'La transcripción puede tener errores. Escucha la frase modelo o vuelve a grabar.'}
                </p>
              </div>
            </div>

            {/* Lo que escuchó el sistema */}
            <div className="bg-surface p-4 rounded-2xl border-2 border-line space-y-2">
              <span className="text-xs font-bold text-ink-3">
                Lo que escuchó el explorador:
              </span>
              <p className="text-lg font-bold text-ink italic" data-testid="transcribed-text">
                «{transcription.transcripcion}»
              </p>

              {/* Desglose de palabras esperadas */}
              {comp && comp.desglose && comp.desglose.length > 0 && (
                <div className="pt-2 border-t border-line flex flex-wrap gap-1.5 items-center">
                  <span className="text-xs text-ink-2 mr-1">Palabras:</span>
                  {comp.desglose.map((pal, idx) => (
                    <span
                      key={idx}
                      className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                        pal.estado === 'correcta'
                          ? 'bg-ok-soft text-ok-ink'
                          : 'bg-warn-soft text-warn-ink'
                      }`}
                    >
                      {pal.palabra} {pal.estado === 'correcta' ? '✓' : '—'}
                    </span>
                  ))}
                  {comp.palabras_adicionales.length > 0 && (
                    <span className="text-xs text-ink-3 ml-1">
                      (adicionales: {comp.palabras_adicionales.join(', ')})
                    </span>
                  )}
                </div>
              )}

              {/* El texto de reconocimiento no mide la pronunciación. */}
              {comp && (
                <div className="pt-2 text-xs text-ink-3">
                  La actividad compara texto reconocido con la frase objetivo. Puede haber errores de transcripción y no evalúa la pronunciación.
                </div>
              )}
            </div>

            {/* Banner de confirmación de persistencia de progreso */}
            {savedNotice && (
              <div
                className="p-3 rounded-2xl bg-violet-50 border-2 border-violet-200 text-violet-900 flex items-center justify-between text-xs font-bold"
                role="status"
              >
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 size={16} className="text-violet-600" />
                  Intento guardado en tu progreso
                </span>
                {savedNotice.xp > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-violet-200 text-violet-900 font-extrabold">
                    +{savedNotice.xp} puntos de práctica
                  </span>
                )}
              </div>
            )}

            {/* Controles para repetir o continuar */}
            <div className="flex gap-3 flex-wrap justify-center pt-2">
              <Btn variant="outline" size="lg" onClick={handleRetry} data-testid="retry-btn">
                <RefreshCw size={16} /> Intentar de nuevo
              </Btn>
              {comp?.es_coincidente && onExit && (
                <Btn size="lg" onClick={onExit}>
                  <CheckCircle2 size={16} /> Finalizar nivel
                </Btn>
              )}
            </div>
          </div>
        )}

        {/* ESTADO: AUDIO VACÍO O CORTO */}
        {state === 'empty' && (
          <div className="space-y-3">
            <AlertCircle size={36} className="text-warn mx-auto" />
            <h4 className="font-display font-semibold text-ink">No pudimos escuchar tu voz</h4>
            <p className="text-sm text-ink-2 max-w-sm">
              {errorMessage || 'Asegúrate de hablar cerca del micrófono con voz clara y tranquila.'}
            </p>
            <Btn size="lg" onClick={handleRetry}>
              <RefreshCw size={16} /> Volver a intentar
            </Btn>
          </div>
        )}

        {/* ESTADO: ERROR RECUPERABLE */}
        {state === 'error' && (
          <div className="space-y-3">
            <AlertCircle size={36} className="text-danger mx-auto" />
            <h4 className="font-display font-semibold text-ink">Ocurrió un problema temporal</h4>
            <p className="text-sm text-ink-2 max-w-sm">
              {errorMessage || 'No se pudo completar el reconocimiento. Intenta grabar de nuevo.'}
            </p>
            <Btn size="lg" onClick={handleRetry}>
              <RefreshCw size={16} /> Reintentar grabación
            </Btn>
          </div>
        )}

        {/* ESTADO: MICRÓFONO BLOQUEADO / DENEGADO */}
        {state === 'blocked' && (
          <div className="space-y-3">
            <MicOff size={36} className="text-danger mx-auto" />
            <h4 className="font-display font-semibold text-ink">Micrófono no disponible</h4>
            <p className="text-sm text-ink-2 max-w-sm">
              {errorMessage || 'Verifica que tu navegador tenga permiso para usar el micrófono en este sitio.'}
            </p>
            <div className="flex gap-2 justify-center">
              <Btn variant="outline" size="lg" onClick={handleRetry}>
                <RefreshCw size={16} /> Comprobar de nuevo
              </Btn>
            </div>
          </div>
        )}
      </div>

      {/* Nota de delimitación no clínica obligatoria */}
      <p className="text-xs text-ink-3 text-center leading-relaxed">
        🔒 Actividad formativa: La coincidencia de texto es una herramienta lúdica y no constituye
        un diagnóstico ni una evaluación clínica fonoaudiológica. Las grabaciones se procesan de forma
        efímera y no se almacenan.
      </p>
    </div>
  );
}
