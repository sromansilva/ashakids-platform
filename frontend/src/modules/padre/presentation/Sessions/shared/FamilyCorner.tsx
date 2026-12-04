import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, HeartHandshake, Info } from 'lucide-react';
import { Btn } from '@/shared/presentation/components/common/Btn';
import './family-corner.css';

type Action = { label: string; icon?: ReactNode } & ({ onClick: () => void; href?: never } | { href: string; onClick?: never });
type Props = { summary?: string; children: ReactNode; actions?: Action[]; defaultOpen?: boolean; tone?: 'violet' | 'teal' | 'orange' };

export function FamilyCorner({ summary = 'Cómo funcionan estos juegos y cómo acompañar', children, actions = [], defaultOpen = false, tone = 'violet' }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();
  return <section className={`family-corner family-corner--${tone}`}>
    <button className="family-corner__header" type="button" aria-expanded={open} aria-controls={contentId} onClick={() => setOpen(value => !value)}>
      <span className="family-corner__badge" aria-hidden="true"><HeartHandshake size={25}/></span>
      <span className="family-corner__heading"><span className="family-corner__title">Para la familia</span><span className="family-corner__summary">{summary}</span></span>
      <span className="family-corner__toggle">{open ? 'Cerrar' : 'Conocer más'}<ChevronDown size={20} aria-hidden="true"/></span>
    </button>
    <div className={`family-corner__reveal ${open ? 'is-open' : ''}`} aria-hidden={!open} id={contentId}>
      <div className="family-corner__inner"><div className="family-corner__copy"><Info size={19} aria-hidden="true"/><div>{children}</div></div>
        {actions.length > 0 && <div className="family-corner__actions">{actions.map(action => action.href ?
          <a key={action.label} className="family-corner__link asha-press asha-press-light" href={action.href} target="_blank" rel="noreferrer">{action.icon}{action.label}</a> :
          <Btn key={action.label} variant="outline" onClick={action.onClick}>{action.icon}{action.label}</Btn>)}</div>}
      </div>
    </div>
  </section>;
}
