import { NarratorNotice } from '../shared/NarratorNotice';
import { useEffect, useState } from 'react';
import { Music2, Play, Volume2 } from 'lucide-react';
import type { WordSpeech } from './WordParts';
import { WordIslandTutorialShell } from './WordIslandTutorialShell';
import './rhyme-tutorial.css';

type Props = { speech: WordSpeech; muted: boolean; volume: number; onVolume: (n: number) => void; onMute: () => void; onBack: () => void; onStart: () => void };
const instructions = 'Encuentra tres parejas que suenan parecido al final. Escucha la primera palabra. Escucha los dibujos de abajo. Elige la que termina parecido.';

export function RhymeTutorial({ speech, muted, volume, onVolume, onMute, onBack, onStart }: Props) {
  const [step, setStep] = useState<number | null>(null);
  useEffect(() => { if (muted) setStep(null); }, [muted]);
  useEffect(() => () => { speech.stop(); }, [speech.stop]);
  function listen() {
    if (muted) return;
    setStep(0);
    speech.speak(instructions, () => setStep(null), fraction => setStep(fraction < .55 ? 0 : fraction < .78 ? 1 : 2));
  }
  return <div className={`rhyme-tutorial${step !== null ? ' is-narrating' : ''}`}>
    <WordIslandTutorialShell title="Palabras que riman" subtitle="Escucha palabras que terminan parecido" volume={volume} muted={muted} onVolume={onVolume} onMute={onMute} onBack={onBack} onSpeak={listen}>
      <h2 className="rhyme-heading">¿Cómo se juega?</h2>
      <div className="rhyme-steps">
        <article className={`rhyme-step rhyme-step--listen${step === 0 ? ' is-active' : ''}`}><b>1</b><h3>Escucha la<br/>primera palabra</h3><div className="rhyme-art rhyme-speaker"><img src="/illustrations/word-island/rhyme-speaker.svg" alt="" /></div><p>Escucha con atención.</p></article>
        <article className={`rhyme-step rhyme-step--options${step === 1 ? ' is-active' : ''}`}><b>2</b><h3>Escucha<br/>las opciones</h3><div className="rhyme-art rhyme-pictures"><img src="/words/island/star.webp" alt=""/><img src="/words/island/moon.webp" alt=""/><Volume2 className="rhyme-sound rhyme-sound--left" aria-hidden="true"/><Volume2 className="rhyme-sound rhyme-sound--right" aria-hidden="true"/></div><p>Escucha las palabras de los dibujos.</p></article>
        <article className={`rhyme-step rhyme-step--match${step === 2 ? ' is-active' : ''}`}><b>3</b><h3>Encuentra<br/>la rima</h3><div className="rhyme-art rhyme-pictures rhyme-match"><div><img src="/words/island/cat.webp" alt="Gato"/><span>Gato</span></div><Music2 className="rhyme-notes" aria-hidden="true"/><div><img src="/words/island/shoe.webp" alt="Zapato"/><span>Zapato</span></div></div><p>Elige la palabra que termina parecido.</p></article>
      </div>
      <div className="rhyme-actions"><button type="button" className="rhyme-listen" disabled={muted} onClick={listen}><Volume2/> Escuchar instrucción</button><button type="button" className="rhyme-start" onClick={onStart}><Play fill="currentColor" aria-hidden="true"/> ¡Vamos a jugar!</button></div>
      <NarratorNotice message={speech.notice}/>
    </WordIslandTutorialShell>
  </div>;
}
