import { afterEach, expect, it, vi } from 'vitest';
import { recordingToWav } from '../../frontend/src/modules/padre/presentation/Sessions/WordGames/recordingWav';

afterEach(()=>vi.unstubAllGlobals());
it('convierte el audio a WAV mono de 16 kHz y limita la duración a diez segundos',async()=>{
  const data = new Float32Array([0, .5, -1]);
  const offline = vi.fn(function(this:{createBufferSource:()=>unknown; destination:object; startRendering:()=>Promise<unknown>}){
    this.destination={}; this.createBufferSource=()=>({connect:vi.fn(),start:vi.fn(),buffer:null});
    this.startRendering=async()=>({getChannelData:()=>data});
  });
  vi.stubGlobal('AudioContext',class {decodeAudioData(){return Promise.resolve({duration:12});} close(){return Promise.resolve();}});
  vi.stubGlobal('OfflineAudioContext',offline);
  const input={arrayBuffer:async()=>new ArrayBuffer(1)} as Blob;
  const blob=await recordingToWav(input);
  expect(offline).toHaveBeenCalledWith(1,160000,16000);
  expect(blob.type).toBe('audio/wav');
  expect(blob.size).toBe(50);
  expect([...data]).toEqual([0,0,0]);
});
