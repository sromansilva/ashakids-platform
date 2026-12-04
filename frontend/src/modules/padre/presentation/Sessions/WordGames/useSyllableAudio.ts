import { useEffect, useRef, useState } from 'react';
import { clinicaService } from '@/modules/clinica/infrastructure/clinicalService';

type Phase = 'idle' | 'requesting' | 'listening' | 'recording' | 'recorded';
export function useSyllableAudio(onClap: () => void, patientId: number) {
 const [phase,setPhase]=useState<Phase>('idle'),[level,setLevel]=useState(0),[url,setUrl]=useState(''),[message,setMessage]=useState('');
 const resources=useRef<{stream:MediaStream|null;context:AudioContext|null;frame:number;recorder:MediaRecorder|null;url:string;generation:number}>({stream:null,context:null,frame:0,recorder:null,url:'',generation:0});
 const clap=useRef(onClap); clap.current=onClap;
 const stop=()=>{const r=resources.current;r.generation++;cancelAnimationFrame(r.frame);if(r.recorder&&r.recorder.state!=='inactive'){r.recorder.ondataavailable=null;r.recorder.onstop=null;r.recorder.stop();}r.recorder=null;r.stream?.getTracks().forEach(t=>t.stop());r.stream=null;void r.context?.close().catch(()=>{});r.context=null;setLevel(0);setPhase('idle');};
 useEffect(()=>{const hide=()=>{if(document.hidden)stop();};document.addEventListener('visibilitychange',hide);return()=>{document.removeEventListener('visibilitychange',hide);stop();const r=resources.current;if(r.url)URL.revokeObjectURL(r.url);};},[]);
 async function start(record:boolean){
  stop();setMessage('');if(!navigator.mediaDevices?.getUserMedia||!window.AudioContext||(record&&typeof MediaRecorder==='undefined')){setMessage('El micrófono no está disponible. Puedes usar las palmadas manuales.');return;}
  const r=resources.current,token=r.generation;setPhase('requesting');
  try{if(!Number.isInteger(patientId)||patientId<=0){setPhase('idle');setMessage('Selecciona el perfil del niño para verificar el consentimiento.');return;}const consent=await clinicaService.getConsent(patientId);if(r.generation!==token)return;if(consent.consentido!==true){setPhase('idle');setMessage('Se necesita el consentimiento vigente. Puedes usar las palmadas manuales.');return;}const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});if(r.generation!==token){stream.getTracks().forEach(t=>t.stop());return;}r.stream=stream;const context=new AudioContext();r.context=context;const source=context.createMediaStreamSource(stream),analyser=context.createAnalyser();analyser.fftSize=1024;source.connect(analyser);const data=new Float32Array(analyser.fftSize);let noise=.012,last=0,previous=0,calibration=performance.now()+700;
   const sample=()=>{if(r.generation!==token)return;analyser.getFloatTimeDomainData(data);let sum=0,peak=0;for(const value of data){sum+=value*value;peak=Math.max(peak,Math.abs(value));}const rms=Math.sqrt(sum/data.length),now=performance.now();setLevel(Math.min(1,rms*9));if(!record&&now>calibration&&peak>Math.max(.11,noise*5)&&rms>Math.max(.035,noise*2.5)&&rms>previous*1.65&&now-last>350){last=now;clap.current();}else if(now>last+250){noise=Math.min(.08,noise*.98+rms*.02);}previous=previous*.65+rms*.35;r.frame=requestAnimationFrame(sample);};sample();
   if(record){if(r.url){URL.revokeObjectURL(r.url);r.url='';setUrl('');}const recorder=new MediaRecorder(stream),chunks:Blob[]=[];r.recorder=recorder;recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=()=>{if(r.generation!==token)return;const blob=new Blob(chunks,{type:recorder.mimeType});r.url=URL.createObjectURL(blob);setUrl(r.url);cancelAnimationFrame(r.frame);stream.getTracks().forEach(t=>t.stop());r.stream=null;void context.close().catch(()=>{});r.context=null;r.recorder=null;setLevel(0);setPhase('recorded');};recorder.start();setPhase('recording');}else setPhase('listening');
  }catch{if(r.generation===token){stop();setMessage('No se pudo activar el micrófono. Puedes continuar con las palmadas manuales.');}}
 }
 function finishRecording(){const r=resources.current;if(r.recorder?.state==='recording')r.recorder.stop();}
 function discardRecording(){if(resources.current.url)URL.revokeObjectURL(resources.current.url);resources.current.url='';setUrl('');stop();}
 return {phase,level,url,message,start,stop,finishRecording,discardRecording};
}
