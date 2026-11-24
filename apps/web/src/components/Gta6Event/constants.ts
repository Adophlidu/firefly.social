import type { MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';

import { GTA6_EVENT_PATHNAME } from '#/constants/gta6Event.js';
import type { ActivityPeriod } from '#/helpers/resolveActivityPeriod.js';

export { GTA6_EVENT_PATHNAME };

/** Name of the backend activity that carries the page's title, description and OG image. */
export const GTA6_EVENT_NAME = 'gta6';

/** DOM id of the featured markets section, the scroll target of the live odds strip. */
export const GTA6_MARKETS_SECTION_ID = 'gta6-markets';

/**
 * Used when the backend activity is missing or its times are invalid:
 * 2026-11-20 00:00 UTC to 2026-11-26 15:00 UTC.
 */
export const GTA6_EVENT_FALLBACK_PERIOD: ActivityPeriod = {
    startTime: Date.UTC(2026, 10, 20, 0, 0, 0),
    endTime: Date.UTC(2026, 10, 26, 15, 0, 0),
};

/** Volume (USD) a market needs for 2, 3, 4 and 5 wanted stars; anything below the first gets 1. */
export const GTA6_HEAT_THRESHOLDS = [10_000, 50_000, 100_000, 200_000];

type Gta6Accent = 'pink' | 'cyan' | 'yellow';

export const GTA6_ACCENTS: Record<Gta6Accent, { color: string; deep: string }> = {
    pink: { color: '#ff2a85', deep: '#3d0f28' },
    cyan: { color: '#00f0ff', deep: '#0d2a38' },
    yellow: { color: '#ffd23f', deep: '#3b3211' },
};

export interface Gta6Market {
    /** Polymarket event slug. */
    slug: string;
    /** Shown until the event loads, and when it fails to. */
    title: string;
    tag: MessageDescriptor;
    accent: Gta6Accent;
}

/** The featured markets, in display order (3 columns x 2 rows on desktop). */
export const GTA6_MARKETS: Gta6Market[] = [
    {
        slug: 'gta-vi-metacritic-score',
        title: '"GTA VI" Metacritic Score?',
        tag: msg`Reviews`,
        accent: 'pink',
    },
    {
        slug: 'how-many-gta-vi-units-sold-reported-before-2027',
        title: 'How many GTA VI units sold reported before 2027?',
        tag: msg`Milestone`,
        accent: 'cyan',
    },
    {
        slug: 'rockstar-releases-pc-version-of-gta-vi-by',
        title: 'Rockstar releases PC version of GTA VI by...?',
        tag: msg`PC Release`,
        accent: 'yellow',
    },
    {
        slug: 'gta-vi-online-released-by',
        title: 'GTA VI Online released by...?',
        tag: msg`Online Release`,
        accent: 'pink',
    },
    {
        slug: 'ishowspeed-finishes-gta-vi-by',
        title: 'IShowSpeed finishes GTA VI by...?',
        tag: msg`Gameplay`,
        accent: 'cyan',
    },
    {
        slug: 'gta-vi-the-album-first-week-sales',
        title: "'GTA VI: The Album' First Week Sales?",
        tag: msg`Milestone`,
        accent: 'yellow',
    },
];
