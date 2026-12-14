'use client';

import { memo, useEffect } from 'react';

import { RipAnimationOverlay } from '#/components/Cards/Gacha/RipAnimationOverlay.js';
import { finishGachaVideo } from '#/hooks/cards/useGachaPullFlow.js';
import { useGachaFlowStore } from '#/store/useGachaFlowStore.js';

/**
 * Renders the rip animation of the running pull, mounted once with the modal cluster so the
 * animation keeps playing (and the result modal still opens) when the pack page unmounts.
 */
export const GachaFlowHost = memo(function GachaFlowHost() {
    const phase = useGachaFlowStore((state) => state.phase);
    const videoUrl = useGachaFlowStore((state) => state.pack?.gachaRippingPackAnimationVideoUrl);

    useEffect(() => {
        const { update } = useGachaFlowStore.getState();
        update({ hostMounted: true });
        return () => update({ hostMounted: false });
    }, []);

    if (!videoUrl || (phase !== 'pulling' && phase !== 'rip-video')) return null;

    return (
        <RipAnimationOverlay
            videoUrl={videoUrl}
            canSkip={phase === 'rip-video'}
            onSkip={finishGachaVideo}
            onEnded={finishGachaVideo}
        />
    );
});
