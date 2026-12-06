import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Mic, Square } from 'lucide-react';
import { sessionsService, type FamilyCapturePending } from '@/modules/clinica/infrastructure/clinicalService';
import {
  PHONETIC_SAMPLE_RATE as SAMPLE_RATE,
  PHONETIC_PACKET_SAMPLES as PACKET_SAMPLES,
  PHONETIC_MIN_CAPTURE_SAMPLES as MIN_SAMPLES,
  PHONETIC_MAX_CAPTURE_SAMPLES as MAX_SAMPLES,
  encodePcm16,
} from '@/shared/application/audio/phoneticCaptureConstants';
import { NO_VOICE_MESSAGE } from '@/shared/application/audio/voiceSignal';
import { ApiError } from '@/core/api/client';
import { AudioDecibelMeter } from '@/shared/presentation/components/common/AudioDecibelMeter';
import { Btn } from './Btn';

export function FamilyPhoneticCaptureWidget({ sessionId, patientName = 'el niño' }: { sessionId: number; patientName?: string }) {
  const queryClient = useQueryClient();
  const [recording, setRecording] = useState(false);
  const [starting, setStarting] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const muteRef = useRef<GainNode | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingRef = useRef(false);
  const captureIdRef = useRef<string | null>(null);
  const packetNumberRef = useRef(0);
  const uploadQueueRef = useRef<Promise<void>>(Promise.resolve());
  const uploadFailedRef = useRef(false);
  const packetSamplesRef = useRef(new Float32Array(PACKET_SAMPLES));
  const packetSamplesCountRef = useRef(0);
  const totalSamplesRef = useRef(0);
  const captureStartedAtRef = useRef(0);
  const startingRef = useRef(false);

  const query = useQuery({
    queryKey: ['family-phonetic-capture', sessionId],
    queryFn: ({ signal }) => sessionsService.capturaFamiliarPendiente(sessionId, signal),
    refetchInterval: 3000,
  });
  const request: FamilyCapturePending | undefined = query.data;
  const queryErrorStatus = query.error instanceof ApiError ? query.error.status : null;

  const stopDevices = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      processorRef.current.disconnect();
    }
    processorRef.current = null;
    sourceRef.current?.disconnect();
    sourceRef.current = null;
    muteRef.current?.disconnect();
    muteRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    const context = contextRef.current;
    contextRef.current = null;
    if (context && context.state !== 'closed') void context.close().catch(() => undefined);
  };

  const discard = (id: string) => {
    void uploadQueueRef.current.finally(() => sessionsService.descartarCapturaFamiliar(sessionId, id).catch(() => undefined));
  };

  const queuePacket = (samples: Float32Array) => {
    const id = captureIdRef.current;
    if (!id || !samples.length) return;
    const packetNumber = packetNumberRef.current++;
    const packet = encodePcm16(samples);
    uploadQueueRef.current = uploadQueueRef.current.then(async () => {
      if (uploadFailedRef.current) {
        packet.fill(0);
        return;
      }
      const formData = new FormData();
      const copy = packet.buffer.slice(packet.byteOffset, packet.byteOffset + packet.byteLength) as ArrayBuffer;
      formData.append('audio', new Blob([copy], { type: 'application/octet-stream' }), `paquete-${packetNumber}.pcm`);
      formData.append('numero_paquete', String(packetNumber));
      try {
        await sessionsService.enviarPaqueteCapturaFamiliar(sessionId, id, formData);
      } catch {
        uploadFailedRef.current = true;
      } finally {
        formData.delete('audio');
        packet.fill(0);
      }
    });
  };

  const stopRecording = () => {
    if (!recordingRef.current) return;
    recordingRef.current = false;
    setRecording(false);
    stopDevices();
    const count = packetSamplesCountRef.current;
    if (count > 0) {
      queuePacket(packetSamplesRef.current.slice(0, count));
      packetSamplesRef.current.fill(0);
      packetSamplesCountRef.current = 0;
    }
    const id = captureIdRef.current;
    if (!id) return;
    void (async () => {
      try {
        await uploadQueueRef.current;
        if (uploadFailedRef.current) throw new Error('packet-upload-failed');
        if (totalSamplesRef.current < MIN_SAMPLES || totalSamplesRef.current > MAX_SAMPLES) throw new Error('invalid-duration');
        await sessionsService.finalizarCapturaFamiliar(sessionId, id);
        setSent(true);
        await queryClient.invalidateQueries({ queryKey: ['family-phonetic-capture', sessionId] });
      } catch (err) {
        // El servidor mide el PCM recibido; si no hay voz reabre la solicitud para repetir la muestra.
        const noVoice = err instanceof ApiError && err.status === 422 && err.message === NO_VOICE_MESSAGE;
        setError(noVoice
          ? NO_VOICE_MESSAGE
          : 'No se pudo enviar la muestra. Confirma que la sesión continúa y que el consentimiento sigue vigente.');
        if (!noVoice) discard(id);
      } finally {
        if (captureIdRef.current === id) captureIdRef.current = null;
      }
    })();
  };

  const startRecording = async () => {
    if (startingRef.current || !request || request.estado !== 'SOLICITADA') return;
    startingRef.current = true;
    setError(null);
    setSent(false);
    setStarting(true);
    let claimedId: string | null = null;
    let microphoneRequested = false;
    let stream: MediaStream | null = null;
    try {
      // El servidor vuelve a comprobar sesión y consentimiento antes de abrir el micrófono.
      await sessionsService.iniciarCapturaFamiliar(sessionId, request.captura_id);
      claimedId = request.captura_id;
      captureIdRef.current = claimedId;
      packetNumberRef.current = 0;
      uploadQueueRef.current = Promise.resolve();
      uploadFailedRef.current = false;
      packetSamplesRef.current.fill(0);
      packetSamplesCountRef.current = 0;
      totalSamplesRef.current = 0;

      microphoneRequested = true;
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
      streamRef.current = stream;

      const AudioContextConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextConstructor) throw new Error('audio-context-unavailable');
      const context = new AudioContextConstructor({ sampleRate: SAMPLE_RATE });
      contextRef.current = context;
      if (context.sampleRate !== SAMPLE_RATE) throw new Error('unsupported-sample-rate');
      await context.resume();
      const source = context.createMediaStreamSource(stream);
      const processor = context.createScriptProcessor(4096, 1, 1);
      const mute = context.createGain();
      mute.gain.value = 0;
      sourceRef.current = source;
      processorRef.current = processor;
      muteRef.current = mute;
      processor.onaudioprocess = (event) => {
        if (!recordingRef.current) {
          for (let channel = 0; channel < event.outputBuffer.numberOfChannels; channel += 1) event.outputBuffer.getChannelData(channel).fill(0);
          return;
        }
        const input = event.inputBuffer.getChannelData(0);
        let index = 0;
        while (index < input.length && totalSamplesRef.current < MAX_SAMPLES) {
          const room = PACKET_SAMPLES - packetSamplesCountRef.current;
          const remaining = MAX_SAMPLES - totalSamplesRef.current;
          const length = Math.min(room, input.length - index, remaining);
          packetSamplesRef.current.set(input.subarray(index, index + length), packetSamplesCountRef.current);
          index += length;
          packetSamplesCountRef.current += length;
          totalSamplesRef.current += length;
          if (packetSamplesCountRef.current === PACKET_SAMPLES) {
            queuePacket(packetSamplesRef.current);
            packetSamplesRef.current.fill(0);
            packetSamplesCountRef.current = 0;
          }
        }
        for (let channel = 0; channel < event.outputBuffer.numberOfChannels; channel += 1) event.outputBuffer.getChannelData(channel).fill(0);
        setSeconds(Math.floor(totalSamplesRef.current / SAMPLE_RATE));
        if (totalSamplesRef.current >= MAX_SAMPLES) stopRecording();
      };
      source.connect(processor);
      processor.connect(mute);
      mute.connect(context.destination);
      captureStartedAtRef.current = Date.now();
      recordingRef.current = true;
      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => {
        const elapsed = Math.min(3, Math.floor((Date.now() - captureStartedAtRef.current) / 1000));
        setSeconds(elapsed);
        if (elapsed >= 3) stopRecording();
      }, 200);
    } catch {
      recordingRef.current = false;
      stopDevices();
      packetSamplesRef.current.fill(0);
      packetSamplesCountRef.current = 0;
      totalSamplesRef.current = 0;
      captureIdRef.current = null;
      if (claimedId) {
        try {
          // Esta liberación no envía ni borra audio; permite reintentar la misma solicitud.
          await sessionsService.liberarClaimCapturaFamiliar(sessionId, claimedId);
          await queryClient.invalidateQueries({ queryKey: ['family-phonetic-capture', sessionId] });
        } catch {
          await query.refetch().catch(() => undefined);
        }
      }
      captureIdRef.current = null;
      setRecording(false);
      setError(microphoneRequested
        ? 'No se pudo acceder al micrófono a 16 kHz. Revisa el permiso del navegador e inténtalo nuevamente; la solicitud quedó disponible para reintentar.'
        : 'La sesión, la solicitud o el consentimiento ya no están vigentes. No se abrió el micrófono. Actualiza la solicitud e inténtalo nuevamente.');
    } finally {
      startingRef.current = false;
      setStarting(false);
    }
  };

  const cancelRequest = async () => {
    if (!request || request.estado !== 'EN_CAPTURA') return;
    try {
      await sessionsService.descartarCapturaFamiliar(sessionId, request.captura_id);
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ['family-phonetic-capture', sessionId] });
    } catch {
      setError('No se pudo cancelar la captura. Actualiza la página e inténtalo nuevamente.');
    }
  };

  useEffect(() => () => {
    recordingRef.current = false;
    stopDevices();
    packetSamplesRef.current.fill(0);
    const id = captureIdRef.current;
    captureIdRef.current = null;
    if (id) discard(id);
  }, [sessionId]);

  useEffect(() => {
    if (!query.isError || !recordingRef.current) return;
    recordingRef.current = false;
    setRecording(false);
    stopDevices();
    uploadFailedRef.current = true;
    packetSamplesRef.current.fill(0);
    packetSamplesCountRef.current = 0;
    totalSamplesRef.current = 0;
    const id = captureIdRef.current;
    captureIdRef.current = null;
    if (id) discard(id);
    setError('La sesión o el consentimiento dejaron de estar vigentes; se detuvo la grabación.');
  }, [query.isError]);

  return (
    <section id={`family-capture-${sessionId}`} tabIndex={-1} className="space-y-3 rounded-3xl border-2 border-ok/25 bg-ok-soft/50 p-4 outline-none" aria-live="polite">
      <div>
        <h3 className="font-display text-sm font-semibold text-ink">Prueba breve desde el dispositivo familiar</h3>
        <p className="mt-1 text-xs leading-relaxed text-ink-2">
          Si el terapeuta solicita una palabra, puedes grabar aquí a {patientName}. Se usa el micrófono de este dispositivo, no el audio de Google Meet. El fragmento dura de 2 a 3 segundos, se procesa para obtener una transcripción tentativa y el terapeuta la revisa; el audio no se guarda.
        </p>
      </div>
      {query.isPending && <p className="text-xs font-semibold text-ink-2">Buscando una solicitud del terapeuta…</p>}
      {queryErrorStatus === 403 && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-warn-ink">
          <span>No se pudo verificar el acceso a esta sesión.</span>
          <Btn variant="outline" size="sm" className="min-h-11" onClick={() => void query.refetch()}>
            Reintentar
          </Btn>
        </div>
      )}
      {queryErrorStatus === 404 && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-warn-ink">
          <span>La sesión no está disponible en este momento.</span>
          <Btn variant="outline" size="sm" className="min-h-11" onClick={() => void query.refetch()}>
            Reintentar
          </Btn>
        </div>
      )}
      {query.error && queryErrorStatus !== 403 && queryErrorStatus !== 404 && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-warn-ink">
          <span>No pudimos consultar si hay una solicitud pendiente.</span>
          <Btn variant="outline" size="sm" className="min-h-11" onClick={() => void query.refetch()}>
            Reintentar
          </Btn>
        </div>
      )}
      {query.isSuccess && !request && !sent && (
        <p className="text-xs text-ink-2">Tu terapeuta no ha pedido una muestra hoy.</p>
      )}
      {request?.estado === 'SOLICITADA' && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-bold text-ink">Palabra solicitada: <span className="text-violet-700">{request.palabra_objetivo}</span> · {request.fonema_objetivo}</p>
          <Btn variant="primary" onClick={() => void startRecording()} disabled={recording || starting} aria-busy={starting} className="text-xs">
            <Mic size={14} /> Iniciar prueba de voz
          </Btn>
        </div>
      )}
      {request?.estado === 'OCUPADA' && <p role="status" className="text-xs font-semibold text-warn-ink">La muestra ya está en captura desde otro dispositivo familiar.</p>}
      {request?.estado === 'EN_CAPTURA' && !recording && !starting && (
        <div className="flex flex-wrap items-center gap-2">
          <p role="status" className="text-xs font-semibold text-violet-800">La prueba está reservada en este dispositivo.</p>
          <button type="button" onClick={() => void cancelRequest()} className="min-h-11 px-2 text-xs font-bold text-ink-2 underline cursor-pointer">Cancelar y pedir otra</button>
        </div>
      )}
      {request?.estado === 'PROCESANDO' && <p role="status" className="text-xs font-semibold text-violet-800">La muestra se está procesando temporalmente.</p>}
      
      {recording && (
        <AudioDecibelMeter
          recording={recording}
          stream={streamRef.current}
          label="Nivel de voz del niño"
        />
      )}

      {recording && (
        <Btn variant="outline" onClick={stopRecording} className="text-xs text-violet-800">
          <Square size={14} /> Detener muestra · {seconds}/3 s
        </Btn>
      )}
      {sent && <p role="status" className="text-xs font-bold text-ok-ink">Muestra enviada. El terapeuta revisará la transcripción durante la sesión.</p>}
      {error && <p role="alert" className="flex items-start gap-2 rounded-2xl bg-warn-soft p-3 text-xs font-semibold text-warn-ink"><AlertCircle size={15} />{error}</p>}
    </section>
  );
}
