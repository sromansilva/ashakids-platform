import './family-game-notice.css';

export function FamilyGameNotice({ optional = false, fallback = false, transcriptRetention = false }: { optional?: boolean; fallback?: boolean; transcriptRetention?: boolean }) {
  return <details className="family-game-notice"><summary>Para el adulto: {optional ? 'este juego puede usar' : 'este juego usa'} el micrófono con tu permiso. Más info</summary><p>Antes de activarlo se comprueba el consentimiento vigente. El audio es temporal y no se guarda.{transcriptRetention ? ' La transcripción del juego puede guardarse con el intento hasta 30 días; luego se elimina mientras el progreso y las estrellas permanecen.' : ''}{fallback ? ' También puedes continuar con «Lo dijo».' : ''}</p></details>;
}
