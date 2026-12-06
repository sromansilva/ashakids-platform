import { CloudRain, Eye, Ear, Flower2, Gift, Heart, Mic, Moon, Music, Search, Smile, Sparkles, Star, Sun, Volume2, Wind } from 'lucide-react';
import type { HoldTheme } from './creativeContent';

export type FaceEmotion = 'happy' | 'sad' | 'surprised' | 'sleepy' | 'smile' | 'kiss' | 'puffer';

export function EmotionFaceSvg({ emotion, size = 120 }: { emotion: FaceEmotion; size?: number }) {
  const isKiss = emotion === 'kiss';
  const isSad = emotion === 'sad';
  const isSurprised = emotion === 'surprised';
  const isSleepy = emotion === 'sleepy';
  const isPuffer = emotion === 'puffer';

  return (
    <svg viewBox="0 0 140 140" width={size} height={size} aria-hidden="true" className="creative-svg-face">
      {/* Head */}
      <circle cx="70" cy="72" r={isPuffer ? 54 : 50} fill="#FFE29A" stroke="#1C1135" strokeWidth="4" />
      {/* Rosy cheeks */}
      <circle cx={isPuffer ? 34 : 38} cy="80" r={isPuffer ? 13 : 8} fill="#F25C8A" opacity={isPuffer ? 0.55 : 0.35} />
      <circle cx={isPuffer ? 106 : 102} cy="80" r={isPuffer ? 13 : 8} fill="#F25C8A" opacity={isPuffer ? 0.55 : 0.35} />

      {/* Eyebrows */}
      {isSad && (
        <>
          <path d="M40 50 Q48 44 56 48" fill="none" stroke="#1C1135" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M84 48 Q92 44 100 50" fill="none" stroke="#1C1135" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}
      {isSurprised && (
        <>
          <path d="M40 43 Q49 35 58 43" fill="none" stroke="#1C1135" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M82 43 Q91 35 100 43" fill="none" stroke="#1C1135" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}

      {/* Eyes */}
      {isSleepy ? (
        <>
          <path d="M40 62 Q49 70 58 62" fill="none" stroke="#1C1135" strokeWidth="4" strokeLinecap="round" />
          <path d="M82 62 Q91 70 100 62" fill="none" stroke="#1C1135" strokeWidth="4" strokeLinecap="round" />
          <text x="106" y="34" fill="#6B46FE" fontSize="16" fontWeight="800" fontFamily="Fredoka, sans-serif">Z</text>
          <text x="118" y="23" fill="#6B46FE" fontSize="12" fontWeight="800" fontFamily="Fredoka, sans-serif">z</text>
        </>
      ) : isSurprised ? (
        <>
          <circle cx="49" cy="60" r="8" fill="#FFFFFF" stroke="#1C1135" strokeWidth="3.5" />
          <circle cx="49" cy="60" r="3.5" fill="#1C1135" />
          <circle cx="91" cy="60" r="8" fill="#FFFFFF" stroke="#1C1135" strokeWidth="3.5" />
          <circle cx="91" cy="60" r="3.5" fill="#1C1135" />
        </>
      ) : isSad ? (
        <>
          <circle cx="49" cy="62" r="5" fill="#1C1135" />
          <circle cx="91" cy="62" r="5" fill="#1C1135" />
          {/* Tear */}
          <path d="M98 70 C102 77 104 82 98 86 C92 82 94 77 98 70 Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="2" />
        </>
      ) : (
        <>
          <circle cx="49" cy="60" r="5.5" fill="#1C1135" />
          <circle cx="51" cy="58" r="2" fill="#FFFFFF" />
          <circle cx="91" cy="60" r="5.5" fill="#1C1135" />
          <circle cx="93" cy="58" r="2" fill="#FFFFFF" />
        </>
      )}

      {/* Mouth */}
      {isSad ? (
        <path d="M52 96 Q70 82 88 96" fill="none" stroke="#1C1135" strokeWidth="4" strokeLinecap="round" />
      ) : isSurprised ? (
        <ellipse cx="70" cy="94" rx="10" ry="13" fill="#F25C8A" stroke="#1C1135" strokeWidth="4" />
      ) : isSleepy ? (
        <ellipse cx="70" cy="92" rx="7" ry="5" fill="#F25C8A" stroke="#1C1135" strokeWidth="3.5" />
      ) : isKiss ? (
        <>
          <path d="M64 88 Q70 84 74 88 Q70 92 74 96 Q70 100 64 96" fill="none" stroke="#D93D72" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M108 46 C108 41 114 38 118 43 C122 38 128 41 128 46 C128 53 118 59 118 59 C118 59 108 53 108 46 Z" fill="#F25C8A" />
        </>
      ) : isPuffer ? (
        <path d="M63 92 L77 92" stroke="#1C1135" strokeWidth="4" strokeLinecap="round" />
      ) : (
        <path d="M46 84 Q70 108 94 84" fill="#FFFFFF" stroke="#1C1135" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export function GameCardIcon({ icon }: { icon: string }) {
  if (icon === 'wind') return <Wind size={44} aria-hidden="true" />;
  if (icon === 'star') return <Star size={44} aria-hidden="true" />;
  if (icon === 'mask') return <Music size={44} aria-hidden="true" />;
  if (icon === 'mic') return <Mic size={44} aria-hidden="true" />;
  if (icon === 'mirror') return <Sparkles size={44} aria-hidden="true" />;
  if (icon === 'palette') return <Heart size={44} aria-hidden="true" />;
  if (icon === 'search') return <Search size={44} aria-hidden="true" />;
  return <Sparkles size={44} aria-hidden="true" />;
}

export function OptionArtwork({ option }: { option: string }) {
  if (/alegre/i.test(option)) return <EmotionFaceSvg emotion="happy" size={44} />;
  if (/triste/i.test(option)) return <EmotionFaceSvg emotion="sad" size={44} />;
  if (/sorprendid/i.test(option)) return <EmotionFaceSvg emotion="surprised" size={44} />;
  if (/dormid/i.test(option)) return <EmotionFaceSvg emotion="sleepy" size={44} />;

  if (/ojo/i.test(option)) return <Eye size={28} aria-hidden="true" />;
  if (/oreja/i.test(option)) return <Ear size={28} aria-hidden="true" />;
  if (/nariz/i.test(option)) return <Flower2 size={28} aria-hidden="true" />;
  if (/boca/i.test(option)) return <Smile size={28} aria-hidden="true" />;

  if (/hola|amiga/i.test(option)) return <Smile size={28} aria-hidden="true" />;
  if (/sorpresa/i.test(option)) return <Gift size={28} aria-hidden="true" />;
  if (/noche|dorm|siesta|cama/i.test(option)) return <Moon size={28} aria-hidden="true" />;
  if (/día/i.test(option)) return <Sun size={28} aria-hidden="true" />;
  if (/lloviendo|plip/i.test(option)) return <CloudRain size={28} aria-hidden="true" />;
  return <Volume2 size={28} aria-hidden="true" />;
}

export function HoldSceneSvg({ theme, progress }: { theme: HoldTheme; progress: number }) {
  const ratio = Math.max(0, Math.min(1, progress / 100));

  if (theme === 'balloon') {
    const scale = 1 + ratio * 0.35;
    const yOffset = -ratio * 22;
    return (
      <svg viewBox="0 0 240 200" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="180" rx="28" fill="#E8FBF8" />
        <circle cx="48" cy="46" r="14" fill="#C9F5EF" />
        <circle cx="192" cy="54" r="10" fill="#96EBDF" />
        <g transform={`translate(120, ${102 + yOffset}) scale(${scale})`}>
          <path d="M0 44 Q-6 66 4 84" fill="none" stroke="#0E7F73" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="0" cy="0" rx="36" ry="44" fill="#1FC7B6" stroke="#1C1135" strokeWidth="4" />
          <ellipse cx="-12" cy="-16" rx="8" ry="12" fill="#96EBDF" opacity="0.7" />
          <circle cx="-11" cy="-4" r="3.5" fill="#1C1135" />
          <circle cx="11" cy="-4" r="3.5" fill="#1C1135" />
          <path d="M-10 10 Q0 20 10 10" fill="none" stroke="#1C1135" strokeWidth="3.5" strokeLinecap="round" />
        </g>
        {ratio >= 0.98 && (
          <>
            <circle cx="58" cy="40" r="6" fill="#FF8A1F" />
            <circle cx="184" cy="38" r="6" fill="#6B46FE" />
            <circle cx="176" cy="140" r="5" fill="#FF8A1F" />
          </>
        )}
      </svg>
    );
  }

  if (theme === 'bubble') {
    const r = 40 + ratio * 28;
    return (
      <svg viewBox="0 0 240 200" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="180" rx="28" fill="#E8FBF8" />
        <circle cx="120" cy="96" r={r} fill="#C9F5EF" stroke="#14A898" strokeWidth="4" />
        <path d={`M ${120 - r * 0.45} ${96 - r * 0.45} A ${r * 0.6} ${r * 0.6} 0 0 1 ${120 + r * 0.1} ${96 - r * 0.65}`} fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
        <circle cx="58" cy="148" r="10" fill="#96EBDF" />
        <circle cx="182" cy="54" r="12" fill="#96EBDF" />
      </svg>
    );
  }

  if (theme === 'pinwheel') {
    const angle = ratio * 360;
    return (
      <svg viewBox="0 0 240 200" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="180" rx="28" fill="#E8FBF8" />
        <line x1="120" y1="92" x2="120" y2="175" stroke="#0E7F73" strokeWidth="7" strokeLinecap="round" />
        <g transform={`translate(120, 92) rotate(${angle})`}>
          <path d="M0 0 L-44 -14 Q-40 -44 0 -44 Z" fill="#1FC7B6" stroke="#1C1135" strokeWidth="3.5" />
          <path d="M0 0 L14 -44 Q44 -40 44 0 Z" fill="#FF8A1F" stroke="#1C1135" strokeWidth="3.5" />
          <path d="M0 0 L44 14 Q40 44 0 44 Z" fill="#6B46FE" stroke="#1C1135" strokeWidth="3.5" />
          <path d="M0 0 L-14 44 Q-44 40 -44 0 Z" fill="#F25C8A" stroke="#1C1135" strokeWidth="3.5" />
          <circle cx="0" cy="0" r="9" fill="#FFFFFF" stroke="#1C1135" strokeWidth="3.5" />
        </g>
      </svg>
    );
  }

  if (theme === 'cloud') {
    const scale = 1 + ratio * 0.25;
    return (
      <svg viewBox="0 0 240 200" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="180" rx="28" fill="#E8FBF8" />
        <g transform={`translate(120, 102) scale(${scale})`}>
          <path d="M-46 18 C-62 18 -66 -8 -44 -14 C-42 -36 -12 -44 4 -28 C20 -42 50 -30 48 -6 C66 -2 64 20 44 20 Z" fill="#FFFFFF" stroke="#14A898" strokeWidth="4" />
          <circle cx="-14" cy="-2" r="3.5" fill="#1C1135" />
          <circle cx="14" cy="-2" r="3.5" fill="#1C1135" />
          <path d="M-8 8 Q0 15 8 8" fill="none" stroke="#1C1135" strokeWidth="3" strokeLinecap="round" />
        </g>
        {ratio > 0.4 && <circle cx="64" cy="48" r="7" fill="#1FC7B6" />}
        {ratio > 0.75 && <circle cx="176" cy="46" r="7" fill="#FF8A1F" />}
      </svg>
    );
  }

  if (theme === 'pufferfish') {
    const scale = 0.95 + ratio * 0.3;
    return (
      <svg viewBox="0 0 240 200" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="180" rx="28" fill="#FFE4EE" />
        <circle cx="44" cy="54" r="10" fill="#FFFFFF" opacity="0.7" />
        <circle cx="190" cy="46" r="14" fill="#FFFFFF" opacity="0.7" />
        <g transform={`translate(120, 104) scale(${scale})`}>
          <path d="M42 0 L64 -18 L64 18 Z" fill="#F25C8A" stroke="#1C1135" strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="0" cy="0" r="44" fill="#FFD2A6" stroke="#1C1135" strokeWidth="4" />
          <circle cx="-18" cy="10" r={8 + ratio * 7} fill="#F25C8A" opacity="0.45" />
          <circle cx="18" cy="10" r={8 + ratio * 7} fill="#F25C8A" opacity="0.45" />
          <circle cx="-14" cy="-10" r="5" fill="#1C1135" />
          <circle cx="14" cy="-10" r="5" fill="#1C1135" />
          <circle cx="0" cy="8" r="5" fill="#D93D72" />
        </g>
      </svg>
    );
  }

  if (theme === 'dandelion') {
    const spread = ratio * 38;
    return (
      <svg viewBox="0 0 240 200" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="180" rx="28" fill="#FFE4EE" />
        <path d="M90 175 Q94 130 96 96" fill="none" stroke="#16A34A" strokeWidth="6" strokeLinecap="round" />
        <circle cx="96" cy="90" r="12" fill="#FFFFFF" stroke="#1C1135" strokeWidth="3" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => {
          const rad = (deg * Math.PI) / 180;
          const x = 96 + Math.cos(rad) * (24 + spread * 0.45) + (idx % 2 === 0 ? spread * 0.7 : spread * 0.3);
          const y = 90 + Math.sin(rad) * (24 + spread * 0.25) - spread * 0.25;
          return <circle key={deg} cx={x} cy={y} r="6" fill="#FFFFFF" stroke="#D93D72" strokeWidth="2.5" />;
        })}
      </svg>
    );
  }

  // cake
  return (
    <svg viewBox="0 0 240 200" className="creative-scene-svg" aria-hidden="true">
      <rect x="10" y="10" width="220" height="180" rx="28" fill="#FFE4EE" />
      <rect x="64" y="108" width="112" height="52" rx="16" fill="#FFFFFF" stroke="#1C1135" strokeWidth="4" />
      <path d="M64 122 Q82 134 100 122 Q118 134 138 122 Q156 134 176 122" fill="none" stroke="#F25C8A" strokeWidth="6" strokeLinecap="round" />
      <rect x="114" y="72" width="12" height="36" rx="4" fill="#1FC7B6" stroke="#1C1135" strokeWidth="3" />
      <path d="M120 44 C128 54 128 66 120 68 C112 66 112 54 120 44 Z" fill="#FF8A1F" stroke="#1C1135" strokeWidth="2.5" transform={`translate(0, ${-ratio * 6}) scale(${1 - ratio * 0.25})`} style={{ transformOrigin: '120px 60px' }} />
      {ratio > 0.5 && (
        <>
          <circle cx="66" cy="58" r="6" fill="#F25C8A" />
          <circle cx="174" cy="54" r="6" fill="#6B46FE" />
          <circle cx="158" cy="40" r="5" fill="#FF8A1F" />
        </>
      )}
    </svg>
  );
}

export function InteractiveDetectiveFace({
  onSelectPart,
  disabled,
  selectedPart,
}: {
  onSelectPart: (part: 'Ojos' | 'Orejas' | 'Nariz' | 'Boca') => void;
  disabled: boolean;
  selectedPart: string | null;
}) {
  const handleHotspotKeyDown = (
    event: React.KeyboardEvent<SVGGElement>,
    part: 'Ojos' | 'Orejas' | 'Nariz' | 'Boca',
  ) => {
    const isActivateKey =
      event.key === 'Enter' ||
      event.key === ' ' ||
      event.key === 'Spacebar' ||
      event.code === 'Space';
    if (!isActivateKey) return;

    event.preventDefault();
    if (disabled || event.repeat) return;
    onSelectPart(part);
  };

  return (
    <div className="creative-detective-wrap">
      <svg viewBox="0 0 240 200" className="creative-scene-svg creative-detective-svg" role="img" aria-label="Carita interactiva: toca ojos, orejas, nariz o boca">
        <rect x="10" y="10" width="220" height="180" rx="28" fill="#FFE4EE" />

        {/* Ears */}
        <g
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label="Tocar Orejas"
          onClick={() => !disabled && onSelectPart('Orejas')}
          onKeyDown={(e) => handleHotspotKeyDown(e, 'Orejas')}
          className={`creative-hotspot ${selectedPart === 'Orejas' ? 'is-selected' : ''}`}
        >
          <rect x="24" y="76" width="44" height="48" rx="16" fill="transparent" />
          <rect x="172" y="76" width="44" height="48" rx="16" fill="transparent" />
          <circle cx="52" cy="100" r="18" fill="#FFD2A6" stroke="#1C1135" strokeWidth="4" />
          <circle cx="188" cy="100" r="18" fill="#FFD2A6" stroke="#1C1135" strokeWidth="4" />
        </g>

        {/* Face base */}
        <circle cx="120" cy="100" r="62" fill="#FFE29A" stroke="#1C1135" strokeWidth="4" />

        {/* Eyes */}
        <g
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label="Tocar Ojos"
          onClick={() => !disabled && onSelectPart('Ojos')}
          onKeyDown={(e) => handleHotspotKeyDown(e, 'Ojos')}
          className={`creative-hotspot ${selectedPart === 'Ojos' ? 'is-selected' : ''}`}
        >
          <rect x="74" y="54" width="92" height="38" rx="18" fill="transparent" />
          <circle cx="96" cy="84" r="11" fill="#FFFFFF" stroke="#1C1135" strokeWidth="3.5" />
          <circle cx="96" cy="84" r="5" fill="#1C1135" />
          <circle cx="144" cy="84" r="11" fill="#FFFFFF" stroke="#1C1135" strokeWidth="3.5" />
          <circle cx="144" cy="84" r="5" fill="#1C1135" />
        </g>

        {/* Nose */}
        <g
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label="Tocar Nariz"
          onClick={() => !disabled && onSelectPart('Nariz')}
          onKeyDown={(e) => handleHotspotKeyDown(e, 'Nariz')}
          className={`creative-hotspot ${selectedPart === 'Nariz' ? 'is-selected' : ''}`}
        >
          <rect x="98" y="93" width="44" height="38" rx="16" fill="transparent" />
          <path d="M114 106 Q120 96 126 106 Q120 112 114 106 Z" fill="#FF9E45" stroke="#1C1135" strokeWidth="3" />
        </g>

        {/* Mouth */}
        <g
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-label="Tocar Boca"
          onClick={() => !disabled && onSelectPart('Boca')}
          onKeyDown={(e) => handleHotspotKeyDown(e, 'Boca')}
          className={`creative-hotspot ${selectedPart === 'Boca' ? 'is-selected' : ''}`}
        >
          <rect x="86" y="132" width="68" height="38" rx="16" fill="transparent" />
          <path d="M96 128 Q120 148 144 128" fill="#FFFFFF" stroke="#1C1135" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
      <p className="creative-tap-hint">Toca una parte de la carita o elige una tarjeta abajo</p>
    </div>
  );
}

export function SceneIllustration({ picture, active = false }: { picture: string; active?: boolean }) {
  // Emotion & Mirror faces
  if (picture === 'happy' || picture === 'sad' || picture === 'surprised' || picture === 'sleepy' || picture === 'smile' || picture === 'kiss' || picture === 'puffer') {
    const isMirror = picture === 'smile' || picture === 'kiss' || picture === 'puffer' || picture === 'surprised';
    return (
      <div className={`creative-scene-frame ${isMirror ? 'is-mirror' : ''} ${active ? 'is-active' : ''}`}>
        <EmotionFaceSvg emotion={picture as FaceEmotion} size={136} />
      </div>
    );
  }

  // Custom storybook SVG scenes
  if (picture === 'sun') {
    return (
      <svg viewBox="0 0 240 180" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="160" rx="28" fill="#E8FBF8" />
        <circle cx="120" cy="88" r="38" fill="#FF9E45" stroke="#1C1135" strokeWidth="4" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return <line key={deg} x1={120 + Math.cos(rad) * 48} y1={88 + Math.sin(rad) * 48} x2={120 + Math.cos(rad) * 60} y2={88 + Math.sin(rad) * 60} stroke="#FF8A1F" strokeWidth="6" strokeLinecap="round" />;
        })}
        <circle cx="108" cy="82" r="4" fill="#1C1135" />
        <circle cx="132" cy="82" r="4" fill="#1C1135" />
        <path d="M108 98 Q120 108 132 98" fill="none" stroke="#1C1135" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (picture === 'moon') {
    return (
      <svg viewBox="0 0 240 180" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="160" rx="28" fill="#351C8F" />
        <circle cx="60" cy="48" r="4" fill="#FFE29A" />
        <circle cx="182" cy="52" r="5" fill="#FFE29A" />
        <circle cx="170" cy="126" r="3.5" fill="#96EBDF" />
        <path d="M132 46 A42 42 0 1 0 162 118 A32 32 0 1 1 132 46 Z" fill="#FFE29A" stroke="#FFFFFF" strokeWidth="3" />
      </svg>
    );
  }

  if (picture === 'butterfly') {
    return (
      <svg viewBox="0 0 240 180" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="160" rx="28" fill="#E8FBF8" />
        <ellipse cx="86" cy="74" rx="34" ry="26" fill="#1FC7B6" stroke="#1C1135" strokeWidth="3.5" />
        <ellipse cx="154" cy="74" rx="34" ry="26" fill="#1FC7B6" stroke="#1C1135" strokeWidth="3.5" />
        <ellipse cx="92" cy="112" rx="24" ry="20" fill="#FF9E45" stroke="#1C1135" strokeWidth="3.5" />
        <ellipse cx="148" cy="112" rx="24" ry="20" fill="#FF9E45" stroke="#1C1135" strokeWidth="3.5" />
        <rect x="113" y="58" width="14" height="72" rx="7" fill="#1C1135" />
        <path d="M116 58 Q104 42 96 46" fill="none" stroke="#1C1135" strokeWidth="3" strokeLinecap="round" />
        <path d="M124 58 Q136 42 144 46" fill="none" stroke="#1C1135" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (picture === 'train') {
    return (
      <svg viewBox="0 0 240 180" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="160" rx="28" fill="#E8FBF8" />
        <circle cx="78" cy="48" r="12" fill="#FFFFFF" stroke="#14A898" strokeWidth="3" />
        <circle cx="56" cy="36" r="8" fill="#FFFFFF" stroke="#14A898" strokeWidth="3" />
        <rect x="64" y="78" width="112" height="52" rx="14" fill="#1FC7B6" stroke="#1C1135" strokeWidth="4" />
        <rect x="128" y="54" width="40" height="36" rx="8" fill="#FF8A1F" stroke="#1C1135" strokeWidth="3.5" />
        <rect x="76" y="58" width="16" height="22" rx="4" fill="#1C1135" />
        <circle cx="88" cy="134" r="14" fill="#351C8F" stroke="#1C1135" strokeWidth="3.5" />
        <circle cx="148" cy="134" r="14" fill="#351C8F" stroke="#1C1135" strokeWidth="3.5" />
      </svg>
    );
  }

  if (picture === 'cat') {
    return (
      <svg viewBox="0 0 240 180" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="160" rx="28" fill="#E8FBF8" />
        <path d="M74 62 L84 32 L106 54 Z" fill="#FFB570" stroke="#1C1135" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M166 62 L156 32 L134 54 Z" fill="#FFB570" stroke="#1C1135" strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="120" cy="96" r="46" fill="#FFB570" stroke="#1C1135" strokeWidth="4" />
        <circle cx="102" cy="88" r="5" fill="#1C1135" />
        <circle cx="138" cy="88" r="5" fill="#1C1135" />
        <polygon points="114,100 126,100 120,108" fill="#F25C8A" />
        <path d="M108 114 Q120 122 132 114" fill="none" stroke="#1C1135" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (picture === 'rocket') {
    return (
      <svg viewBox="0 0 240 180" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="160" rx="28" fill="#351C8F" />
        <circle cx="52" cy="48" r="4" fill="#FFFFFF" />
        <circle cx="186" cy="56" r="5" fill="#FFE29A" />
        <path d="M120 32 C142 54 146 92 140 120 L100 120 C94 92 98 54 120 32 Z" fill="#FFFFFF" stroke="#1C1135" strokeWidth="4" />
        <circle cx="120" cy="76" r="14" fill="#1FC7B6" stroke="#1C1135" strokeWidth="3.5" />
        <path d="M100 104 L82 126 L102 122 Z" fill="#FF8A1F" stroke="#1C1135" strokeWidth="3" />
        <path d="M140 104 L158 126 L138 122 Z" fill="#FF8A1F" stroke="#1C1135" strokeWidth="3" />
        <path d="M110 122 L120 148 L130 122 Z" fill="#FF8A1F" />
      </svg>
    );
  }

  if (picture === 'rainbow') {
    return (
      <svg viewBox="0 0 240 180" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="160" rx="28" fill="#E8FBF8" />
        <path d="M52 130 A68 68 0 0 1 188 130" fill="none" stroke="#F25C8A" strokeWidth="12" strokeLinecap="round" />
        <path d="M66 130 A54 54 0 0 1 174 130" fill="none" stroke="#FF8A1F" strokeWidth="12" strokeLinecap="round" />
        <path d="M80 130 A40 40 0 0 1 160 130" fill="none" stroke="#1FC7B6" strokeWidth="12" strokeLinecap="round" />
        <circle cx="54" cy="134" r="18" fill="#FFFFFF" />
        <circle cx="186" cy="134" r="18" fill="#FFFFFF" />
      </svg>
    );
  }

  if (picture === 'bear') {
    return (
      <svg viewBox="0 0 240 180" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="160" rx="28" fill="#E8FBF8" />
        <circle cx="80" cy="54" r="18" fill="#D99B66" stroke="#1C1135" strokeWidth="3.5" />
        <circle cx="160" cy="54" r="18" fill="#D99B66" stroke="#1C1135" strokeWidth="3.5" />
        <circle cx="120" cy="94" r="46" fill="#D99B66" stroke="#1C1135" strokeWidth="4" />
        <ellipse cx="120" cy="108" rx="20" ry="15" fill="#FFE6CC" />
        <circle cx="102" cy="84" r="5" fill="#1C1135" />
        <circle cx="138" cy="84" r="5" fill="#1C1135" />
        <ellipse cx="120" cy="102" rx="7" ry="5" fill="#1C1135" />
      </svg>
    );
  }

  if (picture === 'gift') {
    return (
      <svg viewBox="0 0 240 180" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="160" rx="28" fill="#E8FBF8" />
        <rect x="74" y="72" width="92" height="72" rx="14" fill="#1FC7B6" stroke="#1C1135" strokeWidth="4" />
        <rect x="66" y="56" width="108" height="24" rx="10" fill="#FF8A1F" stroke="#1C1135" strokeWidth="4" />
        <rect x="112" y="56" width="16" height="88" fill="#FFE29A" stroke="#1C1135" strokeWidth="3" />
        <circle cx="106" cy="46" r="12" fill="none" stroke="#F25C8A" strokeWidth="5" />
        <circle cx="134" cy="46" r="12" fill="none" stroke="#F25C8A" strokeWidth="5" />
      </svg>
    );
  }

  if (picture === 'frog') {
    return (
      <svg viewBox="0 0 240 180" className="creative-scene-svg" aria-hidden="true">
        <rect x="10" y="10" width="220" height="160" rx="28" fill="#E8FBF8" />
        <circle cx="90" cy="60" r="18" fill="#4ADE80" stroke="#1C1135" strokeWidth="3.5" />
        <circle cx="150" cy="60" r="18" fill="#4ADE80" stroke="#1C1135" strokeWidth="3.5" />
        <ellipse cx="120" cy="104" rx="50" ry="38" fill="#4ADE80" stroke="#1C1135" strokeWidth="4" />
        <circle cx="90" cy="60" r="7" fill="#1C1135" />
        <circle cx="150" cy="60" r="7" fill="#1C1135" />
        <path d="M94 108 Q120 126 146 108" fill="none" stroke="#1C1135" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <div className="creative-scene-frame">
      <Sparkles size={64} aria-hidden="true" />
    </div>
  );
}
