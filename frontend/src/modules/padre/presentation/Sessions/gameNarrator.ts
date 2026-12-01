// Static narration, shared by both worlds. No remote TTS or native-voice fallback.
export const voiceKey = (text: string) => text.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
export function createGameNarrator(files: Record<string, string>, base: string, notice: (message: string) => void) {
  let audio: HTMLAudioElement | null = null;
  let version = 0;
  let volume = 1;
  function stop() {
    version++; window.speechSynthesis?.cancel();
    if (audio) { audio.onended = null; audio.onerror = null; audio.ontimeupdate = null; audio.pause(); audio.removeAttribute('src'); audio.load(); audio = null; }
  }
  function speak(text: string, onEnded?: () => void, onProgress?: (fraction: number) => void) {
    stop(); notice('');
    const file = files[voiceKey(text)];
    if (!file || typeof Audio === 'undefined') { notice('Esta indicación no tiene audio disponible. Puedes seguir con las imágenes y el texto.'); onEnded?.(); return; }
    const token = version, player = new Audio(file.startsWith('/') ? file : `${base}/${file}`);
    audio = player;
    player.volume = volume;
    if (onProgress) player.ontimeupdate = () => { if (token === version && Number.isFinite(player.duration) && player.duration > 0) onProgress(player.currentTime / player.duration); };
    const failed = () => { if (token !== version) return; stop(); notice('No se pudo escuchar. Puedes continuar con las imágenes.'); onEnded?.(); };
    player.onerror = failed; player.onended = () => { if (token === version) { stop(); onEnded?.(); } };
    try { void player.play().catch(failed); } catch { failed(); }
  }
  function setVolume(nextVolume: number) {
    volume = Math.max(0, Math.min(1, nextVolume));
    if (audio) audio.volume = volume;
  }
  return { speak, stop, setVolume };
}
