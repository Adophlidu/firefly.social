'use client';

import { memo, useCallback, useEffect } from 'react';

import { FestiveBurstLayer } from '#/components/Festive/FestiveBurstLayer.js';
import { FestivePublishConfetti } from '#/components/Festive/FestivePublishConfetti.js';
import { FestiveSnowGlobe } from '#/components/Festive/FestiveSnowGlobe.js';
import { usePathname } from '#/esm/navigation.js';
import { FESTIVE_LIKE_EVENT, FESTIVE_POST_PUBLISHED_EVENT, setFestiveEffectsMounted } from '#/helpers/festiveEvents.js';
import { resolveFestiveRouteMood } from '#/helpers/resolveFestiveRouteMood.js';
import { useFestiveSound } from '#/hooks/useFestiveSound.js';

/**
 * The Christmas skin's moments, mounted by FestiveRoot only while the skin is on: the like burst,
 * the publish confetti, the snow-globe easter egg and their (opt-in) sounds. Every piece listens to
 * window events, so the action components only dispatch and never wait on any of this.
 */
export const FestiveExtras = memo(function FestiveExtras() {
    const play = useFestiveSound();
    const fullyFestive = resolveFestiveRouteMood(usePathname()) === 'full';

    useEffect(() => {
        setFestiveEffectsMounted(true);
        return () => setFestiveEffectsMounted(false);
    }, []);

    useEffect(() => {
        const onLike = () => play('like');
        const onPublished = () => play('publish');
        window.addEventListener(FESTIVE_LIKE_EVENT, onLike);
        window.addEventListener(FESTIVE_POST_PUBLISHED_EVENT, onPublished);
        return () => {
            window.removeEventListener(FESTIVE_LIKE_EVENT, onLike);
            window.removeEventListener(FESTIVE_POST_PUBLISHED_EVENT, onPublished);
        };
    }, [play]);

    const onShake = useCallback(() => play('blizzard'), [play]);

    return (
        <>
            <FestiveBurstLayer />
            <FestivePublishConfetti />
            <FestiveSnowGlobe enabled={fullyFestive} onShake={onShake} />
        </>
    );
});
