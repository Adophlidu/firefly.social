'use client';

import { memo, useEffect, useState } from 'react';

import { RipStage } from '#/components/Cards/Gacha/Rip/RipStage.js';
import { finishGachaVideo } from '#/hooks/cards/useGachaPullFlow.js';
import { useGachaFlowStore } from '#/store/useGachaFlowStore.js';

/**
 * Renders the rip stage of the running pull, mounted once with the modal cluster so the animation
 * keeps playing (and the result modal still opens) when the pack page unmounts. The stage stays up
 * into the `result` phase until its card has flown into the result modal.
 */
export const GachaFlowHost = memo(function GachaFlowHost() {
    const phase = useGachaFlowStore((state) => state.phase);
    const pack = useGachaFlowStore((state) => state.pack);
    const quantity = useGachaFlowStore((state) => state.quantity);
    const result = useGachaFlowStore((state) => state.result);
    const runId = useGachaFlowStore((state) => state.runId);
    /** The run whose stage is up; a result reached without the stage (a recovered pull) never mounts it. */
    const [stageRun, setStageRun] = useState<number | null>(null);

    useEffect(() => {
        const { update } = useGachaFlowStore.getState();
        update({ hostMounted: true });
        return () => update({ hostMounted: false });
    }, []);

    const animating = phase === 'pulling' || phase === 'rip-video';
    if (animating && stageRun !== runId) setStageRun(runId);

    if (!pack || stageRun !== runId || (!animating && phase !== 'result')) return null;

    return (
        <RipStage
            key={runId}
            pack={pack}
            quantity={quantity}
            draws={phase === 'pulling' ? null : (result?.draws ?? null)}
            onContinue={finishGachaVideo}
            onExited={() => setStageRun(null)}
        />
    );
});
