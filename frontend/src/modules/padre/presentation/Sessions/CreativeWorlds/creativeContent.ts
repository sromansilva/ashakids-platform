export type World = 'VOZ' | 'OROFACIAL';

export type RoundKind = 'choice' | 'hold' | 'imitate' | 'pads' | 'face-tap';

export type HoldTheme = 'balloon' | 'bubble' | 'pinwheel' | 'cloud' | 'pufferfish' | 'dandelion' | 'cake';

export type SoundPad = {
  id: string;
  label: string;
  phrase: string;
  tone: 'soft' | 'bright' | 'long';
};

export type CreativeRound = {
  id: string;
  kind: RoundKind;
  picture: string;
  prompt: string;
  hint?: string;
  options?: string[];
  answer?: string;
  holdTheme?: HoldTheme;
  holdLabel?: string;
  imitateTip?: string;
  pads?: SoundPad[];
};

export type CreativeGame = {
  id: string;
  title: string;
  icon: string;
  badge: string;
  description: string;
  steps: [string, string, string];
  rounds: CreativeRound[];
};

export const creativeGames: Record<World, CreativeGame[]> = {
  VOZ: [
    {
      id: 'voice:breath',
      title: 'El soplo mágico',
      icon: 'wind',
      badge: 'Soplo suave',
      description: 'Mantén pulsado el botón para soplar suave y hacer crecer cada figura.',
      steps: ['Mira la figura que vamos a inflar.', 'Mantén pulsado mientras soplas suave.', 'Suelta y continúa cuando está lista.'],
      rounds: [
        {
          id: 'breath-balloon',
          kind: 'hold',
          picture: 'balloon',
          holdTheme: 'balloon',
          holdLabel: 'Mantén pulsado para inflar el globo',
          prompt: 'Sopla despacito mientras mantienes pulsado el botón para inflar el globo turquesa.',
          hint: 'Suelta cuando el globo llegue arriba. Si paras antes, puedes seguir soplando.',
        },
        {
          id: 'breath-bubble',
          kind: 'hold',
          picture: 'bubble',
          holdTheme: 'bubble',
          holdLabel: 'Mantén pulsado para hacer una pompa',
          prompt: 'Haz crecer una pompa de jabón gigante con un soplo largo y tranquilo.',
          hint: '¡Qué bien! Mantén un poquito más hasta que brille.',
        },
        {
          id: 'breath-pinwheel',
          kind: 'hold',
          picture: 'pinwheel',
          holdTheme: 'pinwheel',
          holdLabel: 'Mantén pulsado para girar el molinillo',
          prompt: 'Sopla suave para que el molinillo de colores dé vueltas en el jardín.',
          hint: 'Tu soplo hace girar las aspas despacito.',
        },
        {
          id: 'breath-cloud',
          kind: 'hold',
          picture: 'cloud',
          holdTheme: 'cloud',
          holdLabel: 'Mantén pulsado para llenar la nube',
          prompt: 'Llena de aire suave la nube viajera para que suenen sus notas musicales.',
          hint: 'Un último soplo suave para completar la melodía.',
        },
      ],
    },
    {
      id: 'voice:echo',
      title: 'El eco de las estrellas',
      icon: 'star',
      badge: 'Imitar con ritmo',
      description: 'Escucha la frase, imítala a tu manera mientras avanza el reloj visual y toca las estrellas.',
      steps: ['Escucha la frase de la escena.', 'Imítala a tu manera con el reloj.', 'Toca una estrella y continúa.'],
      rounds: [
        {
          id: 'echo-sun',
          kind: 'imitate',
          picture: 'sun',
          prompt: 'Escucha y di a tu manera: «Hola, sol brillante».',
          imitateTip: 'Puedes decirlo suave, como saludando por la mañana.',
        },
        {
          id: 'echo-butterfly',
          kind: 'imitate',
          picture: 'butterfly',
          prompt: 'Escucha y di con alegría: «Vuela alto, mariposa».',
          imitateTip: 'Imagina que acompañas a la mariposa por el jardín.',
        },
        {
          id: 'echo-moon',
          kind: 'imitate',
          picture: 'moon',
          prompt: 'Escucha y di bajito y dulce: «Buenas noches, luna».',
          imitateTip: 'Usa una voz tranquila, como un susurro bonito.',
        },
        {
          id: 'echo-train',
          kind: 'imitate',
          picture: 'train',
          prompt: 'Alarga el sonido como un tren feliz: «Uuu-uuu, ahí va el tren».',
          imitateTip: 'Sostén la «u» un ratito mientras brilla el reloj.',
        },
      ],
    },
    {
      id: 'voice:melody',
      title: 'Las voces del cuento',
      icon: 'mask',
      badge: 'Elegir frase',
      description: 'Escucha cada escena y elige qué diría nuestro amigo con su voz.',
      steps: ['Mira y escucha la escena.', 'Elige la frase que mejor encaja.', 'Continúa a la siguiente historia.'],
      rounds: [
        {
          id: 'melody-bear',
          kind: 'choice',
          picture: 'bear',
          prompt: 'El osito saluda a su amiga en el parque. ¿Qué podría decir?',
          options: ['¡Hola, amiga!', 'Buenas noches, cama', 'Adiós, zapato'],
          answer: '¡Hola, amiga!',
        },
        {
          id: 'melody-gift',
          kind: 'choice',
          picture: 'gift',
          prompt: 'El conejo recibe un regalo con lazo. ¿Qué podría decir?',
          options: ['¡Qué sorpresa!', 'Está lloviendo', 'Tengo sueño'],
          answer: '¡Qué sorpresa!',
        },
        {
          id: 'melody-moon',
          kind: 'choice',
          picture: 'moon',
          prompt: 'La luna aparece en el cielo. ¿Cómo podemos despedirnos?',
          options: ['Buenos días', 'Buenas noches', 'A jugar fútbol'],
          answer: 'Buenas noches',
        },
        {
          id: 'melody-frog',
          kind: 'choice',
          picture: 'frog',
          prompt: 'La ranita escucha gotitas de lluvia. ¿Qué canta feliz?',
          options: ['¡Plip, plip, qué fresquito!', 'Tengo mucha sed', 'A dormir la siesta'],
          answer: '¡Plip, plip, qué fresquito!',
        },
      ],
    },
    {
      id: 'voice:story',
      title: 'El micrófono de las notas',
      icon: 'mic',
      badge: 'Tocar y crear',
      description: 'Toca los botones sonoros para darle voz a cada escena del cuento.',
      steps: ['Observa la escena del cuento.', 'Toca al menos dos botones de sonido.', 'Continúa para descubrir otra escena.'],
      rounds: [
        {
          id: 'story-cat',
          kind: 'pads',
          picture: 'cat',
          prompt: 'Mira al gatito curioso. Toca los sonidos para jugar con él.',
          pads: [
            { id: 'cat-soft', label: 'Miau bajito', phrase: 'Miau, miau, dice el gatito suave.', tone: 'soft' },
            { id: 'cat-happy', label: 'Miau alegre', phrase: '¡Miau! Qué ganas de jugar.', tone: 'bright' },
            { id: 'cat-purr', label: 'Ronroneo', phrase: 'Prrr, prrr, está muy contento.', tone: 'long' },
          ],
        },
        {
          id: 'story-rocket',
          kind: 'pads',
          picture: 'rocket',
          prompt: '¡Preparamos el cohete! Toca los sonidos del despegue.',
          pads: [
            { id: 'rocket-count', label: 'Cuenta atrás', phrase: 'Tres, dos, uno, ¡listos!', tone: 'soft' },
            { id: 'rocket-zoom', label: 'Despegue', phrase: '¡Fiuuu! El cohete sube al espacio.', tone: 'bright' },
            { id: 'rocket-stars', label: 'Saludo espacial', phrase: '¡Hola, estrellas brillantes!', tone: 'long' },
          ],
        },
        {
          id: 'story-rainbow',
          kind: 'pads',
          picture: 'rainbow',
          prompt: 'Toca las notas para iluminar cada color del arcoíris.',
          pads: [
            { id: 'rain-la', label: 'La la la', phrase: 'La, la, la, sale el sol.', tone: 'soft' },
            { id: 'rain-uh', label: '¡Uau!', phrase: '¡Uau! Mira cuántos colores.', tone: 'bright' },
            { id: 'rain-hum', label: 'Tarareo', phrase: 'Mmm, qué arcoíris tan bonito.', tone: 'long' },
          ],
        },
      ],
    },
  ],
  OROFACIAL: [
    {
      id: 'gesture:mirror',
      title: 'El espejo encantado',
      icon: 'mirror',
      badge: 'Imitar gestos',
      description: 'Observa el gesto en el espejo mágico e imítalo con calma mientras avanza el reloj.',
      steps: ['Mira el gesto en el espejo.', 'Imítalo con calma usando el reloj.', 'Toca una estrella y continúa.'],
      rounds: [
        {
          id: 'mirror-smile',
          kind: 'imitate',
          picture: 'smile',
          prompt: 'Mira la carita feliz. Regálale una sonrisa grande y tranquila.',
          imitateTip: 'Estira las comisuras despacito, sin apuro.',
        },
        {
          id: 'mirror-surprised',
          kind: 'imitate',
          picture: 'surprised',
          prompt: 'Mira la carita sorprendida. Haz una «O» redondita con los labios.',
          imitateTip: 'Abre los ojos y forma un círculo suave con la boca.',
        },
        {
          id: 'mirror-kiss',
          kind: 'imitate',
          picture: 'kiss',
          prompt: 'Junta los labios suavemente y envía un beso al aire.',
          imitateTip: 'Si te resulta cómodo, haz un sonido cortito al soltarlo.',
        },
        {
          id: 'mirror-puffer',
          kind: 'imitate',
          picture: 'puffer',
          prompt: 'Llena tus mejillas de aire como un pez globo y suéltalo despacio.',
          imitateTip: 'Aguanta un momento y luego deja salir el aire.',
        },
      ],
    },
    {
      id: 'gesture:blow',
      title: 'Mejillas infladas',
      icon: 'wind',
      badge: 'Inflar y soplar',
      description: 'Mantén pulsado el botón para inflar mejillas y hacer volar sorpresas.',
      steps: ['Observa la sorpresa de la escena.', 'Mantén pulsado mientras soplas suave.', 'Suelta y continúa cuando está lista.'],
      rounds: [
        {
          id: 'blow-puffer',
          kind: 'hold',
          picture: 'pufferfish',
          holdTheme: 'pufferfish',
          holdLabel: 'Mantén pulsado para inflar al pez',
          prompt: 'Infla tus mejillas mientras mantienes el botón para ayudar al pez globo.',
          hint: '¡Genial! Sigue un poco más hasta que nade feliz.',
        },
        {
          id: 'blow-dandelion',
          kind: 'hold',
          picture: 'dandelion',
          holdTheme: 'dandelion',
          holdLabel: 'Mantén pulsado para soplar suave',
          prompt: 'Sopla despacito con los labios en «O» para que vuelen las semillas.',
          hint: 'Mira cómo viajan las semillitas con tu soplo.',
        },
        {
          id: 'blow-cake',
          kind: 'hold',
          picture: 'cake',
          holdTheme: 'cake',
          holdLabel: 'Mantén pulsado para soplar la velita',
          prompt: 'Da un soplo largo y suave para encender chispitas de fiesta en el pastel.',
          hint: '¡Casi listo! Un poquito más de aire suave.',
        },
      ],
    },
    {
      id: 'gesture:emotions',
      title: 'Caritas con emoción',
      icon: 'palette',
      badge: 'Emociones',
      description: 'Observa cada expresión diferente y descubre cómo se siente nuestro amigo.',
      steps: ['Observa la expresión de la carita.', 'Elige cómo crees que se siente.', 'Continúa para descubrir otra emoción.'],
      rounds: [
        {
          id: 'emo-happy',
          kind: 'choice',
          picture: 'happy',
          prompt: 'Esta carita sonríe con ojos brillantes. ¿Cómo parece sentirse?',
          options: ['Alegre', 'Triste', 'Dormida'],
          answer: 'Alegre',
        },
        {
          id: 'emo-sad',
          kind: 'choice',
          picture: 'sad',
          prompt: 'Esta carita tiene una lágrima en la mejilla. ¿Cómo parece sentirse?',
          options: ['Alegre', 'Triste', 'Sorprendida'],
          answer: 'Triste',
        },
        {
          id: 'emo-surprised',
          kind: 'choice',
          picture: 'surprised',
          prompt: 'Esta carita abre mucho los ojos y la boca. ¿Cómo parece sentirse?',
          options: ['Sorprendida', 'Dormida', 'Triste'],
          answer: 'Sorprendida',
        },
        {
          id: 'emo-sleepy',
          kind: 'choice',
          picture: 'sleepy',
          prompt: 'Esta carita cierra los ojos para descansar. ¿Cómo parece sentirse?',
          options: ['Dormida', 'Alegre', 'Sorprendida'],
          answer: 'Dormida',
        },
      ],
    },
    {
      id: 'gesture:detective',
      title: 'Detectives de la carita',
      icon: 'search',
      badge: 'Tocar y descubrir',
      description: 'Toca la parte correcta directamente en la carita o elige la tarjeta.',
      steps: ['Escucha la pregunta sobre la cara.', 'Toca la parte o elige una tarjeta.', 'Continúa para descubrir otra parte.'],
      rounds: [
        {
          id: 'det-eyes',
          kind: 'face-tap',
          picture: 'eyes',
          prompt: '¿Con qué parte de la cara miramos las estrellas?',
          options: ['Ojos', 'Orejas', 'Nariz'],
          answer: 'Ojos',
        },
        {
          id: 'det-nose',
          kind: 'face-tap',
          picture: 'nose',
          prompt: '¿Qué parte usamos para oler una flor?',
          options: ['Boca', 'Nariz', 'Orejas'],
          answer: 'Nariz',
        },
        {
          id: 'det-ears',
          kind: 'face-tap',
          picture: 'ear',
          prompt: '¿Con qué parte escuchamos una canción?',
          options: ['Orejas', 'Ojos', 'Boca'],
          answer: 'Orejas',
        },
        {
          id: 'det-mouth',
          kind: 'face-tap',
          picture: 'mouth',
          prompt: '¿Con qué parte sonreímos y enviamos un beso al aire?',
          options: ['Boca', 'Nariz', 'Orejas'],
          answer: 'Boca',
        },
      ],
    },
  ],
};
