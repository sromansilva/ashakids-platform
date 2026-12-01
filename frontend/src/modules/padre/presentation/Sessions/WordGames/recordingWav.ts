/** Decode the browser recording and encode a bounded, mono 16 kHz WAV in memory. */
export async function recordingToWav(blob: Blob): Promise<Blob> {
  const context = new AudioContext();
  try {
    const source = await context.decodeAudioData(await blob.arrayBuffer());
    const frames = Math.min(Math.ceil(source.duration * 16000), 160000);
    if (!frames) throw new Error('La grabación no contiene audio.');
    const offline = new OfflineAudioContext(1, frames, 16000);
    const player = offline.createBufferSource();
    player.buffer = source; player.connect(offline.destination); player.start();
    const output = await offline.startRendering();
    const samples = output.getChannelData(0);
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);
    const write = (at:number, text:string) => { for(let i=0;i<text.length;i++)view.setUint8(at+i,text.charCodeAt(i)); };
    write(0,'RIFF'); view.setUint32(4,36+samples.length*2,true); write(8,'WAVE'); write(12,'fmt ');
    view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,1,true); view.setUint32(24,16000,true);
    view.setUint32(28,32000,true); view.setUint16(32,2,true); view.setUint16(34,16,true); write(36,'data'); view.setUint32(40,samples.length*2,true);
    for(let i=0;i<samples.length;i++){const sample=Math.max(-1,Math.min(1,samples[i]));view.setInt16(44+i*2,sample<0?sample*32768:sample*32767,true);}
    samples.fill(0);
    return new Blob([buffer],{type:'audio/wav'});
  } finally { await context.close(); }
}
