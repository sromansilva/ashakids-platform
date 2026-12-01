import { Star } from 'lucide-react';

/** El contador refleja las rondas o parejas reales de cada juego. */
export function ForestProgress({ className, label, value, total }: { className:string; label:string; value:number; total:number }) {
  return <div className={className} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={value}>
    <strong>{label}:</strong><span aria-hidden="true">{Array.from({length:total},(_,index)=><Star key={index} className={index<value?'is-lit':''} fill="currentColor"/>)}</span><b>{value}/{total}</b>
  </div>;
}
