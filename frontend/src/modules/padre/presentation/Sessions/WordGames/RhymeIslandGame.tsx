import { NarratorNotice } from '../shared/NarratorNotice';
import { useState } from 'react';
import { Check, Lightbulb, RotateCcw, Volume2 } from 'lucide-react';
import { choiceWords, pickRounds, rhymes, words, type WordId, type WordPlayMode } from './wordContent';
import type { WordSpeech } from './WordParts';
import { WordIslandTutorialShell } from './WordIslandTutorialShell';
import './rhyme-island-game.css';

type Props = { speech: WordSpeech; mode: WordPlayMode; muted: boolean; volume: number; onVolume: (n: number) => void; onMute: () => void; onBack: () => void; onRestart: () => void; onComplete: () => void };
export function RhymeIslandGame({ speech, mode, muted, volume, onVolume, onMute, onBack, onRestart, onComplete }: Props) {
  const [rounds] = useState(() => pickRounds(rhymes));
  const [orders] = useState(() => rounds.map(round => choiceWords(round.answer, round.options, mode)));
  const [index, setIndex] = useState(0), [selected, setSelected] = useState<WordId | null>(null), [solved, setSolved] = useState(false), [hint, setHint] = useState(false), [message, setMessage] = useState('');
  const round = rounds[index], target = words[round.target], answer = words[round.answer];
  const prompt = `Escucha: ${target.name}. Busca una palabra que termine parecido.`;
  const pair = `${target.name} y ${answer.name} terminan en ${round.ending}.`;
  function speak(text: string) { if (!muted) speech.speak(text); }
  function check() {
    if (!selected || solved) return;
    if (selected !== round.answer) { setMessage('Escucha sus finales. ¿Suenan parecido?'); return; }
    setSolved(true); setMessage(`¡Riman! ${pair}`); speak(pair);
  }
  function next() { if (index === rounds.length - 1) { onComplete(); return; } setIndex(index + 1); setSelected(null); setSolved(false); setHint(false); setMessage(''); }
  return <div className="rhyme-game"><WordIslandTutorialShell title="Palabras que riman" subtitle="Escucha palabras que terminan parecido" variant="game" volume={volume} muted={muted} onVolume={onVolume} onMute={onMute} onBack={onBack} onSpeak={() => speak(prompt)}>
    <div className="rhyme-game-top"><div className="rhyme-progress" role="progressbar" aria-label="Rimas descubiertas" aria-valuemin={0} aria-valuemax={rounds.length} aria-valuenow={index + (solved ? 1 : 0)}><span>Rimas descubiertas:</span>{rounds.map((_, i) => <b key={i} className={i < index + (solved ? 1 : 0) ? 'is-done' : ''}>{i + 1}</b>)}<strong>{index + (solved ? 1 : 0)}/{rounds.length}</strong></div><button type="button" className="rhyme-reset" onClick={onRestart}><RotateCcw/> Empezar otra vez</button></div>
    <div className="rhyme-question"><h2>¿Qué termina parecido a {target.name.toLowerCase()}?</h2><button type="button" onClick={() => speak(prompt)} disabled={muted}><Volume2/> Escuchar</button></div>
    <div className="rhyme-target"><img src={target.image} alt=""/><strong>{target.name}</strong></div>
    <div className="rhyme-options">{orders[index].map(id => <div className="rhyme-option" key={id}><button type="button" className={`rhyme-option-card${selected === id ? ' is-selected' : ''}${solved && id === round.answer ? ' is-correct' : ''}`} aria-label={`Elegir ${words[id].name}`} aria-pressed={selected === id} disabled={solved} onClick={() => { setSelected(id); setMessage(''); speak(words[id].name); }}><img src={words[id].image} alt=""/><strong>{words[id].name}</strong></button><button type="button" className="rhyme-option-listen" aria-label={`Escuchar ${words[id].name}`} disabled={muted} onClick={() => speak(words[id].name)}><Volume2/> Escuchar</button></div>)}</div>
    <div className="rhyme-game-actions"><button type="button" className="rhyme-hint" onClick={() => { setHint(true); speak(pair); }}><Lightbulb/> Dame una pista</button>{solved ? <button type="button" className="rhyme-confirm" onClick={next}>{index === rounds.length - 1 ? 'Terminar juego' : 'Continuar'}</button> : <button type="button" className="rhyme-confirm" disabled={!selected} onClick={check}><Check/> ¡Estas riman!</button>}</div>
    <p className="rhyme-game-message" role="status">{message || (hint ? pair : '')}</p><NarratorNotice message={speech.notice}/>
  </WordIslandTutorialShell></div>;
}
