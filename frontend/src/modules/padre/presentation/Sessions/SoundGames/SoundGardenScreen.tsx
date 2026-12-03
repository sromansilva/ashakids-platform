import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Music2, Play, Sparkles, Star, Volume2, VolumeX } from 'lucide-react';
import { animalById } from './soundContent';
import type { SoundGame } from './soundGames';
import './sound-garden-screen.css';

type PracticeState = 'idle' | 'saving' | 'saved' | 'error';

export function SoundGardenScreen({
  adventures,
  completedIds,
  muted,
  volume,
  practiceState,
  onBack,
  onToggleMuted,
  onVolumeChange,
  onSelectAdventure,
  onAdventureButtonRef,
  onRetrySave,
  familyDetails,
}: {
  adventures: readonly SoundGame[];
  completedIds: readonly string[];
  muted: boolean;
  volume: number;
  practiceState: PracticeState;
  onBack: () => void;
  onToggleMuted: () => void;
  onVolumeChange: (volume: number) => void;
  onSelectAdventure: (id: SoundGame['id']) => void;
  onAdventureButtonRef?: (id: SoundGame['id'], node: HTMLButtonElement | null) => void;
  onRetrySave: () => void;
  familyDetails?: React.ReactNode;
}) {
  const completed = adventures.filter((adventure) => completedIds.includes(adventure.id)).length;
  const [interacted, setInteracted] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const contextRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const waterRef = useRef<AudioBufferSourceNode | null>(null);
  const birdTimerRef = useRef<number | null>(null);
  const tonesRef = useRef<OscillatorNode[]>([]);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  const interactedRef = useRef(false);

  volumeRef.current = volume;
  mutedRef.current = muted;
  interactedRef.current = interacted;

  const ensureAudio = useCallback(() => {
    if (typeof window === 'undefined' || !window.AudioContext) return null;
    if (!contextRef.current) {
      const context = new window.AudioContext();
      const master = context.createGain();
      master.gain.value = mutedRef.current ? 0 : volumeRef.current;
      master.connect(context.destination);
      contextRef.current = context;
      masterRef.current = master;
    }
    if (contextRef.current.state === 'suspended') void contextRef.current.resume();
    return contextRef.current;
  }, []);

  const stopAmbience = useCallback(() => {
    if (birdTimerRef.current !== null) {
      window.clearInterval(birdTimerRef.current);
      birdTimerRef.current = null;
    }
    if (waterRef.current) {
      try { waterRef.current.stop(); } catch { /* already stopped */ }
      waterRef.current.disconnect();
      waterRef.current = null;
    }
  }, []);

  const stopTones = useCallback(() => {
    tonesRef.current.forEach((tone) => {
      try { tone.stop(); } catch { /* already finished */ }
    });
    tonesRef.current = [];
  }, []);

  const playNotes = useCallback((notes: readonly number[], spacing = 0.13, duration = 0.18, wave: OscillatorType = 'sine') => {
    const context = ensureAudio();
    const master = masterRef.current;
    if (!context || !master || mutedRef.current || volumeRef.current <= 0) return;
    notes.forEach((frequency, index) => {
      const tone = context.createOscillator();
      const envelope = context.createGain();
      const startAt = context.currentTime + index * spacing;
      tone.type = wave;
      tone.frequency.setValueAtTime(frequency, startAt);
      tone.frequency.exponentialRampToValueAtTime(Math.max(120, frequency * 0.82), startAt + duration);
      envelope.gain.setValueAtTime(0.0001, startAt);
      envelope.gain.exponentialRampToValueAtTime(0.12, startAt + 0.025);
      envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + duration + 0.02);
      tone.connect(envelope);
      envelope.connect(master);
      tone.onended = () => {
        tone.disconnect();
        envelope.disconnect();
        tonesRef.current = tonesRef.current.filter((activeTone) => activeTone !== tone);
      };
      tonesRef.current.push(tone);
      tone.start(startAt);
      tone.stop(startAt + duration + 0.03);
    });
  }, [ensureAudio]);

  const startAmbience = useCallback(() => {
    if (!interactedRef.current || mutedRef.current || waterRef.current) return;
    const context = ensureAudio();
    const master = masterRef.current;
    if (!context || !master) return;

    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < channel.length; index += 1) {
      channel[index] = (Math.random() * 2 - 1) * 0.12;
    }
    const water = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const level = context.createGain();
    water.buffer = buffer;
    water.loop = true;
    filter.type = 'lowpass';
    filter.frequency.value = 720;
    level.gain.value = 0.035;
    water.connect(filter);
    filter.connect(level);
    level.connect(master);
    water.start();
    waterRef.current = water;

    birdTimerRef.current = window.setInterval(() => {
      if (!mutedRef.current) playNotes([1960, 2480, 2210], 0.11, 0.12, 'sine');
    }, 6800);
  }, [ensureAudio, playNotes]);

  const activateAudio = useCallback(() => {
    setInteracted(true);
    interactedRef.current = true;
    const context = ensureAudio();
    if (context && masterRef.current) {
      masterRef.current.gain.setTargetAtTime(mutedRef.current ? 0 : volumeRef.current, context.currentTime, 0.04);
    }
  }, [ensureAudio]);

  useEffect(() => {
    const context = contextRef.current;
    const master = masterRef.current;
    if (context && master) {
      master.gain.setTargetAtTime(muted ? 0 : volume, context.currentTime, 0.06);
    }
    if (muted) {
      stopAmbience();
      stopTones();
    } else {
      startAmbience();
    }
  }, [muted, volume, startAmbience, stopAmbience, stopTones]);

  useEffect(() => {
    if (completed !== adventures.length || completed === 0) return;
    setCelebrating(true);
    const timer = window.setTimeout(() => setCelebrating(false), 2400);
    return () => window.clearTimeout(timer);
  }, [completed, adventures.length]);

  useEffect(() => () => {
    stopAmbience();
    stopTones();
    if (contextRef.current && contextRef.current.state !== 'closed') void contextRef.current.close();
    contextRef.current = null;
    masterRef.current = null;
  }, [stopAmbience, stopTones]);

  async function chooseAdventure(adventure: SoundGame) {
    if (choosing) return;
    setChoosing(true);
    activateAudio();
    stopAmbience();
    const soundByAdventure: Record<string, number[]> = {
      explore: [659, 880, 1047],
      identify: [784, 659, 523],
      pairs3: [523, 659, 784, 988],
    };
    if (!muted) {
      playNotes(soundByAdventure[adventure.id] ?? [659, 880], 0.12, 0.17, 'triangle');
      await new Promise((resolve) => window.setTimeout(resolve, 480));
    }
    onSelectAdventure(adventure.id);
  }

  function toggleSound() {
    activateAudio();
    onToggleMuted();
  }

  return (
    <div className="sound-garden-viewport">
      <section className="sound-garden-screen" aria-labelledby="sound-garden-title">
        <div className="sound-garden-landscape" aria-hidden="true" />

        <button type="button" className="sound-garden-back" onClick={onBack} aria-label="Volver al mapa del taller">
          <ArrowLeft size={20} aria-hidden="true" />
          <span>Volver al mapa del taller</span>
        </button>

        <div className="sound-garden-audio" aria-label="Controles de sonido">
          <button
            type="button"
            className="sound-garden-audio-toggle"
            aria-pressed={!muted}
            aria-label={muted ? 'Sonido desactivado' : 'Sonido activado'}
            onClick={toggleSound}
          >
            {muted ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
            <span>Sonido {muted ? 'desactivado' : 'activado'}</span>
          </button>
          <label className="sound-garden-volume">
            <span>Volumen</span>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={Math.round(volume * 100)}
              aria-label="Volumen general"
              onChange={(event) => {
                activateAudio();
                onVolumeChange(Number(event.currentTarget.value) / 100);
              }}
            />
            <span className="sound-garden-volume-value">{Math.round(volume * 100)}%</span>
          </label>
        </div>

        <header className="sound-garden-heading">
          <div className="sound-garden-title-plaque">
            <img src="/illustrations/sound-garden/title-plaque-v1.png" alt="" aria-hidden="true" />
            <h1 id="sound-garden-title"><span>El Jardín de los</span><strong>Sonidos</strong></h1>
          </div>
          <p>¡Conoce a los amigos del jardín y descubre sus sonidos!</p>
        </header>

        <svg className="sound-garden-butterfly sound-garden-butterfly--one" viewBox="0 0 64 48" aria-hidden="true">
          <path d="M31 23C23 4 5 3 7 17c1 8 11 11 23 9C22 36 11 43 17 46c8 4 15-7 15-19C37 39 47 47 53 41c6-7-5-14-19-16 15-4 22-12 15-18-7-6-15 4-18 16Z" fill="#ffc928" stroke="#ff79d3" strokeWidth="4" />
          <path d="M32 20c-2 7-2 15 1 22" fill="none" stroke="#5d2a9d" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <svg className="sound-garden-butterfly sound-garden-butterfly--two" viewBox="0 0 64 48" aria-hidden="true">
          <path d="M31 23C23 4 5 3 7 17c1 8 11 11 23 9C22 36 11 43 17 46c8 4 15-7 15-19C37 39 47 47 53 41c6-7-5-14-19-16 15-4 22-12 15-18-7-6-15 4-18 16Z" fill="#9ae2ff" stroke="#8350d5" strokeWidth="4" />
          <path d="M32 20c-2 7-2 15 1 22" fill="none" stroke="#5d2a9d" strokeWidth="3" strokeLinecap="round" />
        </svg>

        <div className="sound-garden-adventures" aria-label="Aventuras del jardín">
          {adventures.map((adventure, index) => (
            <article
              key={adventure.id}
              className={'sound-garden-adventure sound-garden-adventure--' + adventure.id}
              aria-labelledby={'sound-garden-adventure-' + adventure.id}
            >
              <img
                className="sound-garden-board"
                src={'/illustrations/sound-garden/adventure-' + ['gold', 'lilac', 'pink'][index] + '-v1.png'}
                alt=""
                aria-hidden="true"
              />
              <Sparkles className="sound-garden-glint sound-garden-glint--left" size={21} aria-hidden="true" />
              <Sparkles className="sound-garden-glint sound-garden-glint--right" size={17} aria-hidden="true" />
              <div className="sound-garden-adventure-content">
                <div className={'sound-garden-art sound-garden-art--' + adventure.id}>
                  {adventure.id === 'explore' && <img className="sound-garden-xylophone" src="/illustrations/sound-garden/xylophone-v1.png" alt="" aria-hidden="true" />}
                  {adventure.id === 'identify' && <img className="sound-garden-dog" src="/illustrations/sound-garden/dog-headphones-v1.png" alt="" aria-hidden="true" />}
                  {adventure.id === 'pairs3' && <div className="sound-garden-animal-cards" role="img" aria-label="Tarjetas ilustradas de un pollito, una vaca y un gato">
                    {[animalById('chick'), animalById('cow'), animalById('cat')].map((animal) => (
                      <span className="sound-garden-animal-card" key={animal.id}>
                        <img src={animal.image} alt="" aria-hidden="true" />
                      </span>
                    ))}
                  </div>}
                </div>
                <h2 id={'sound-garden-adventure-' + adventure.id}>
                  {adventure.id === 'explore' ? <>Toca y<br />descubre</> : adventure.id === 'identify' ? <>¿Quién está<br />sonando?</> : adventure.id === 'pairs3' ? <>El reto de<br />tres parejas</> : adventure.title}
                </h2>
                <button
                  type="button"
                  className="sound-garden-play"
                  disabled={choosing}
                  aria-label={'Jugar ' + adventure.title}
                  ref={(node) => onAdventureButtonRef?.(adventure.id, node)}
                  onClick={() => void chooseAdventure(adventure)}
                >
                  {completedIds.includes(adventure.id) ? <Check size={20} aria-hidden="true" /> : <Play size={20} fill="currentColor" aria-hidden="true" />}
                  <span>{choosing ? 'Preparando…' : '¡A jugar!'}</span>
                </button>
              </div>
            </article>
          ))}
        </div>

        <aside className={'sound-garden-progress' + (celebrating ? ' is-celebrating' : '')} aria-label={'Mi progreso: ' + completed + ' de ' + adventures.length + ' aventuras'}>
          <Star className="sound-garden-progress-star" size={45} fill="currentColor" aria-hidden="true" />
          <div className="sound-garden-progress-copy">
            <strong>Mi progreso</strong>
            <span>{completed} de {adventures.length} aventuras</span>
            <div className="sound-garden-progress-track" role="progressbar" aria-label="Aventuras completadas" aria-valuemin={0} aria-valuemax={adventures.length} aria-valuenow={completed}>
              <span style={{ width: ((completed / adventures.length) * 100) + '%' }} />
            </div>
          </div>
          <span className="sound-garden-chest" aria-hidden="true">
            <img src={completed === adventures.length ? '/words/games/treasure-v104.webp' : '/illustrations/sound-garden/chest-closed-v1.png'} alt="" />
          </span>
        </aside>

        {celebrating && <p className="sound-garden-complete" role="status"><Sparkles size={18} aria-hidden="true" />¡Completaste las tres aventuras!</p>}
        {practiceState !== 'idle' && <p className={'sound-garden-save sound-garden-save--' + practiceState} role={practiceState === 'error' ? 'alert' : 'status'}>
          {practiceState === 'saving' ? 'Guardando…' : practiceState === 'saved' ? 'Participación registrada.' : 'No se pudo guardar el progreso.'}
          {practiceState === 'error' && <button type="button" onClick={onRetrySave}>Reintentar</button>}
        </p>}

        {familyDetails}
        <Music2 className="sound-garden-note sound-garden-note--one" size={25} aria-hidden="true" />
        <Music2 className="sound-garden-note sound-garden-note--two" size={19} aria-hidden="true" />
      </section>
    </div>
  );
}
