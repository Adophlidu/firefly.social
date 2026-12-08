import Wordmark from '@dimensiondev/assets/firefly.svg';
import MiniLogo from '@dimensiondev/assets/miniLogo.svg';
import { memo } from 'react';

import { dynamic } from '#/esm/dynamic.js';
import { useFestiveSkin } from '#/hooks/useFestiveSkin.js';

// Loaded only while the Christmas skin is on, so the rest of the year ships none of it.
const FestiveLogoSnow = dynamic(
    () => import('@dimensiondev/ui/festive/FestiveLogoSnow').then((m) => m.FestiveLogoSnow),
    {
        ssr: false,
    },
);
const FestiveSantaHat = dynamic(
    () => import('@dimensiondev/ui/festive/FestiveSantaHat').then((m) => m.FestiveSantaHat),
    {
        ssr: false,
    },
);

/**
 * The flame at its natural 31x40 with the wordmark beside it. Both sidebar modes render the
 * same flame, so collapsing the sidebar only fades the wordmark out: the flame never moves or
 * changes size.
 *
 * `data-festive="logo"` is the Christmas skin's hook (the lantern glow behind the flame, see
 * @dimensiondev/ui festive/FestiveChrome.css); it has no styles while the skin is off.
 */
export const SideBarLogo = memo(function SideBarLogo() {
    const festive = useFestiveSkin();

    return (
        <span className="flex items-center text-main" data-festive="logo">
            <MiniLogo width={31} height={40} />
            {/* Worn in both sidebar modes, like the flame. */}
            {festive ? <FestiveSantaHat /> : null}
            <Wordmark width={93} height={16} className="sidebar-expanded-only ml-5 translate-y-[3px]" />
            {/* Fades with the wordmark it sits on (sidebar-expanded-only). */}
            {festive ? <FestiveLogoSnow className="sidebar-expanded-only" /> : null}
        </span>
    );
});
