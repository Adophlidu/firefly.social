'use client';

import { memo, useEffect } from 'react';

import { FestiveBurstLayer } from '#/components/Festive/FestiveBurstLayer.js';
import { FestivePublishConfetti } from '#/components/Festive/FestivePublishConfetti.js';
import { FestiveSnowGlobe } from '#/components/Festive/FestiveSnowGlobe.js';
import { usePathname } from '#/esm/navigation.js';
import { setFestiveEffectsMounted } from '#/helpers/festiveEvents.js';
import { resolveFestiveRouteMood } from '#/helpers/resolveFestiveRouteMood.js';

/**
 * The Christmas skin's moments, mounted by FestiveRoot only while the skin is on: the like burst,
 * the publish confetti and the snow-globe easter egg. Every piece listens to window events, so
 * the action components only dispatch and never wait on any of this.
 */
export const FestiveExtras = memo(function FestiveExtras() {
    const fullyFestive = resolveFestiveRouteMood(usePathname()) === 'full';

    useEffect(() => {
        setFestiveEffectsMounted(true);
        return () => setFestiveEffectsMounted(false);
    }, []);

    return (
        <>
            <FestiveBurstLayer />
            <FestivePublishConfetti />
            <FestiveSnowGlobe enabled={fullyFestive} />
        </>
    );
});
