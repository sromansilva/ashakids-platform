import { useEffect, useRef, useState } from 'react';
import { voiceService, type TranscripcionRespuesta } from '@/modules/mundo_asha/infrastructure/voiceService';
import { clinicaService } from '@/modules/clinica/infrastructure/clinicalService';
import { recordingToWav } from './recordingWav';
import { ApiError } from '@/core/api/client';
import { createSpeechPauseDetector } from './speechPause';

type Phase = 'ready' | 'requesting' | 'recording' | 'processing' | 'result' | 'error';

export function useWordRecorder(target: string, stopSpeech: () => void, patientId: number, options?: { autoStopAfterSpeech?: boolean; fallbackHint?: string }) {
  const fallback = options?.fallbackHint ?? 'Puedes seguir con las imágenes.';
  const [phase, setPhase] = useState<Phase>('ready');
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<TranscripcionRespuesta | null>(null);
  const [recordingUrl, setRecordingUrl] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [levels, setLevels] = useState<number[]>(Array(24).fill(0));
  const meter = useRef<{context:AudioContext; frame:number} | null>(null);
  const phaseRef = useRef<Phase>('ready');
  const generation = useRef(0);
  const alive = useRef(true);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clock = useRef<ReturnType<typeof setInterval> | null>(null);
  const request = useRef<AbortController | null>(null);
  const url = useRef('');
  const chunks = useRef<Blob[]>([]);
  const busy = phase === 'requesting' || phase === 'recording' || phase === 'processing';

  function update(next: Phase) { phaseRef.current = next; setPhase(next); }
  function closeTracks() {
    if (meter.current) { cancelAnimationFrame(meter.current.frame); void meter.current.context.close().catch(()=>{}); meter.current=null; }
    if (clock.current) clearInterval(clock.current);
    clock.current=null;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }
  function release() {
    generation.current++;
    request.current?.abort();
    request.current = null;
    if (recorder.current) {
      recorder.current.onstop = null;
      recorder.current.ondataavailable = null;
      recorder.current.onerror = null;
      if (recorder.current.state !== 'inactive') recorder.current.stop();
      recorder.current = null;
    }
    closeTracks();
    chunks.current = [];
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = '';
  }
  function cancel() {
    release(); setRecordingUrl(''); setResult(null); update('ready');
    setMessage('La grabación se ha detenido. Puedes volver a empezar.');
  }
  useEffect(() => {
    alive.current = true;
    const hide = () => {
      if (!document.hidden) return;
      if (['requesting', 'recording'].includes(phaseRef.current)) cancel();
      else if (phaseRef.current === 'processing') {
        generation.current++;
        request.current?.abort(); request.current = null;
        if (timer.current) clearTimeout(timer.current);
        timer.current = null;
        update('error');
        setMessage('Se detuvo la transcripción al cambiar de pestaña. Puedes escuchar tu grabación o intentarlo otra vez.');
      }
    };
    document.addEventListener('visibilitychange', hide);
    return () => { alive.current = false; release(); document.removeEventListener('visibilitychange', hide); };
    // This hook belongs to a single keyed word round.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function start() {
    if (['requesting', 'recording', 'processing'].includes(phaseRef.current)) return;
    release(); stopSpeech(); setRecordingUrl(''); setResult(null); setMessage(''); setElapsed(0); setLevels(Array(24).fill(0));
    const token = generation.current;
    const current = () => alive.current && generation.current === token;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      update('error'); setMessage(`Aquí no está disponible el micrófono. ${fallback}`); return;
    }
    update('requesting');
    try {
      if (!Number.isInteger(patientId) || patientId <= 0) {
        update('error'); setMessage('Selecciona el perfil del niño y confirma su consentimiento antes de grabar.'); return;
      }
      setMessage('Verificando el consentimiento vigente…');
      let consent;
      try {
        consent = await clinicaService.getConsent(patientId);
      } catch {
        if (current()) { update('error'); setMessage('No pudimos verificar el consentimiento. Comprueba la conexión antes de grabar.'); }
        return;
      }
      if (!current()) return;
      if (consent.consentido !== true) {
        update('error'); setMessage('El tutor debe autorizar el reconocimiento de voz para este niño antes de grabar.'); return;
      }
      setMessage('');
      const device = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      if (!current()) { device.getTracks().forEach(track => track.stop()); return; }
      stream.current = device;
      let heardSound = false;
      let canMeasureSound = false;
      let meterContext: AudioContext | null = null;
      try {
        const context = new AudioContext(); meterContext = context;
        const analyser = context.createAnalyser(); analyser.fftSize = 128;
        context.createMediaStreamSource(device).connect(analyser);
        const samples = new Uint8Array(analyser.frequencyBinCount);
        const waveform = new Uint8Array(analyser.fftSize);
        const pauseDetected = createSpeechPauseDetector();
        const updateMeter = () => {
          if (!meter.current) return;
          analyser.getByteFrequencyData(samples);
          setLevels(Array.from({length:24},(_,i)=>samples[i]/255));
          analyser.getByteTimeDomainData(waveform);
          canMeasureSound = true;
          if (waveform.some(value => Math.abs(value - 128) > 4)) heardSound = true;
          if (options?.autoStopAfterSpeech && recorder.current?.state === 'recording') {
            if (pauseDetected(waveform, performance.now())) { recorder.current.stop(); return; }
          }
          meter.current.frame=requestAnimationFrame(updateMeter);
        };
        meter.current={context,frame:requestAnimationFrame(updateMeter)};
      } catch { if (meterContext) void meterContext.close().catch(() => {}); }
      const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']
        .find(type => MediaRecorder.isTypeSupported(type));
      // Do not record a format which the existing backend cannot decode/validate.
      if (!mimeType || mimeType === 'audio/mp4') throw new Error('Este navegador no ofrece un formato de grabación compatible. Puedes jugar con las imágenes.');
      const deviceRecorder = new MediaRecorder(device, { mimeType });
      recorder.current = deviceRecorder;
      let size = 0;
      deviceRecorder.ondataavailable = event => {
        if (!current() || !event.data.size) return;
        size += event.data.size;
        if (size > 5 * 1024 * 1024) {
          release(); update('error'); setMessage('La grabación es muy grande. Prueba con una palabra breve.'); return;
        }
        chunks.current.push(event.data);
      };
      deviceRecorder.onerror = () => {
        if (!current()) return;
        release(); update('error'); setMessage('El micrófono se ha interrumpido. Puedes intentarlo otra vez.');
      };
      deviceRecorder.onstop = async () => {
        if (!current()) return;
        closeTracks();
        const audio = new Blob(chunks.current, { type: deviceRecorder.mimeType || mimeType });
        chunks.current = [];
        if (audio.size < 500) { update('error'); setMessage('La grabación fue muy breve. Pulsa el micrófono y di la palabra.'); return; }
        url.current = URL.createObjectURL(audio); setRecordingUrl(url.current);
        update('processing');
        const controller = new AbortController(); request.current = controller;
        timer.current = setTimeout(() => controller.abort(), 45000);
        try {
          const wav = await recordingToWav(audio);
          if (!current()) return;
          const response = await voiceService.transcribe(wav, { targetPhrase: target, patientId, signal: controller.signal });
          if (!current()) return;
          if (response.estado !== 'OK' || !response.transcripcion.trim()) {
            update('error'); setMessage(`No logramos reconocer la palabra. Escúchala y vuelve a probar. ${fallback}`); return;
          }
          setResult(response); update('result');
        } catch (error) {
          if (!current()) return;
          update('error');
          const detail=error instanceof ApiError && error.data && typeof error.data==='object' && 'mensaje' in error.data && typeof error.data.mensaje==='string' ? error.data.mensaje : '';
          setMessage(controller.signal.aborted ? `La respuesta está tardando. Puedes volver a intentar. ${fallback}` : detail || 'No pudimos procesar la grabación. Inténtalo otra vez.');
        } finally {
          if (current()) { if (timer.current) clearTimeout(timer.current); timer.current = null; request.current = null; }
        }
      };
      deviceRecorder.start(250);
      update('recording');
      const started=performance.now();
      clock.current=setInterval(()=>setElapsed(Math.min(10,Math.floor((performance.now()-started)/1000))),200);
      timer.current = setTimeout(() => {
        if (!current() || deviceRecorder.state !== 'recording') return;
        if (canMeasureSound && !heardSound) {
          release(); update('error'); setMessage(`No escuchamos ningún sonido. ${fallback}`);
        } else deviceRecorder.stop();
      }, 10000);
    } catch (error) {
      if (!current()) return;
      release(); update('error');
      setMessage(error instanceof DOMException && error.name === 'NotAllowedError'
        ? `El micrófono no tiene permiso. Puedes habilitarlo en el navegador. ${fallback}`
        : error instanceof Error && error.message.includes('formato') ? error.message
          : `No encontramos un micrófono disponible. Puedes conectarlo o continuar. ${fallback}`);
    }
  }
  return { phase, busy, message, result, recordingUrl, elapsed, levels, start, cancel, stop: () => {
    if (recorder.current?.state === 'recording') recorder.current.stop();
  } };
}
