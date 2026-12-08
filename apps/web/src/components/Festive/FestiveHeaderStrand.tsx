'use client';

import { memo } from 'react';

import { dynamic } from '#/esm/dynamic.js';
import { useFestiveSkin } from '#/hooks/useFestiveSkin.js';

// Loaded only while the Christmas skin is on, so the rest of the year ships none of it.
const FestiveGarland = dynamic(() => import('@dimensiondev/ui/festive/FestiveGarland').then((m) => m.FestiveGarland), {
    ssr: false,
});

/**
 * The lighter string of lights across the content column's sticky header (Christmas skin).
 * FestiveDecor.css shows it from md up and only on routes with the full atmosphere, so trading and
 * chat headers stay bare.
 */
export const FestiveHeaderStrand = memo(function FestiveHeaderStrand() {
    const festive = useFestiveSkin();
    return festive ? <FestiveGarland variant="strand" /> : null;
});
