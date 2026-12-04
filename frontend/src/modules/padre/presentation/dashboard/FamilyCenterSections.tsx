import type { RefObject } from 'react';
import { CircleHelp } from 'lucide-react';
import { FamilyTrackingPanel } from '@/shared/presentation/components/common/FamilyTrackingPanel';
import type { View } from '@/shared/domain/types/navigation';
import { MiCaminoAsha } from '@/modules/padre/presentation/journey/camino/MiCaminoAsha';

export function FamilyChildJourney({ go, headingRef }: { go: (view: View) => void; headingRef?: RefObject<HTMLHeadingElement | null> }) {
  return (
    <MiCaminoAsha go={go} titleRef={headingRef} />
  );
}

export function FamilyAdultArea({ go, familyName }: { go: (view: View) => void; familyName?: string }) {
  return (
    <div className="fc-adult">
      <FamilyTrackingPanel mode="journey" go={go} familyName={familyName} embedded />
      <nav className="fc-family-support" aria-label="Más opciones de familia">
        <button type="button" onClick={() => go('padre/ayuda')}>
          <CircleHelp size={18} aria-hidden="true" />
          Ayuda
        </button>
      </nav>
    </div>
  );
}
