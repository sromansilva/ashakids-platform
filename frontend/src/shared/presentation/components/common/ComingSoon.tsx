import { Clock3 } from 'lucide-react';
import { Btn } from './Btn';

export function ComingSoon({ title, description, actionLabel, onAction }: { title: string; description?: string; actionLabel?: string; onAction?: () => void }) {
  return <section className="coming-soon p-6 sm:p-10 max-w-5xl mx-auto text-ink">
    <h1 className="font-display text-2xl font-bold">{title}</h1>
    <div className="mt-8 py-12 text-center asha-card">
      <Clock3 size={32} className="mx-auto text-violet-700 mb-4" aria-hidden="true"/>
      <h2 className="font-display text-lg font-semibold">Próximamente</h2>
      <p className="text-base text-ink-2 mt-2 max-w-md mx-auto px-4">{description ?? 'Este apartado estará disponible en una próxima actualización.'}</p>
      {actionLabel && onAction && <Btn variant="secondary" className="mt-6" onClick={onAction}>{actionLabel}</Btn>}
    </div>
  </section>;
}
