import { PublicIllustration } from '@/shared/presentation/components/illustrations/PublicIllustration';
import type { useLanding } from './useLanding';
import { CalendarDays, Gamepad2, Video } from 'lucide-react';

type Props = Pick<ReturnType<typeof useLanding>, 'familyJourney'>;

const journeyIcons = [CalendarDays, Video, Gamepad2];

export function LandingComoUnaFamiliaPodria({ familyJourney }: Props) {
  return (
    <section className="landing-section landing-stories">
      <div className="landing-container">
        <div className="landing-section-heading landing-stories-heading">
          <PublicIllustration src="/illustrations/family-play-v54.png" alt="" loading="lazy" width={190} height={190} />
          <div>
            <h2>
              Cómo funciona en
              <br />
              <span>3 pasos sencillos</span>
            </h2>
          </div>
        </div>
        <ol className="landing-story-grid list-none p-0 m-0">
          {familyJourney.map((item, idx) => {
            const Icon = journeyIcons[idx] ?? CalendarDays;
            return (
              <li key={item.step} className="asha-card asha-glass landing-glass landing-story">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <span className="inline-grid place-items-center w-11 h-11 rounded-2xl bg-violet-100 text-violet-800">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <span className="font-display text-sm font-bold text-ink-3">{item.step}</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-ink mb-2">{item.title}</h3>
                <p className="text-ink-2 text-sm leading-relaxed m-0">{item.desc}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
