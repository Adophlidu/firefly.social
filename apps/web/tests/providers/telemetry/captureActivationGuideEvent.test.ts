import { Source } from '@dimensiondev/enums';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { dismissActivationGuide, seedActivationGuide } from '#/helpers/activationGuide.js';
import { completeActivationStep } from '#/providers/telemetry/captureActivationGuideEvent.js';
import { capturePostActionEvent } from '#/providers/telemetry/capturePostActionEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';

const captureEventInSafe = vi.fn();

vi.mock('#/providers/telemetry/index.js', () => ({
    TelemetryProvider: {
        // capturePostActionEvent awaits captureEvent; the guide orchestrator uses captureEventInSafe.
        captureEvent: async (...args: unknown[]) => captureEventInSafe(...args),
        captureEventInSafe: (...args: unknown[]) => captureEventInSafe(...args),
    },
}));

let session: { profileId: string } | null = null;

const { flagState } = vi.hoisted(() => ({ flagState: { activationGuide: true } }));

vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: flagState }));

vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: {
        getState: () => ({ currentProfileSession: session }),
    },
}));

vi.mock('#/providers/telemetry/getPostEventParameters.js', () => ({
    getPostEventParameters: () => ({}),
    getSelfPostEventParameters: () => ({}),
}));

function createStorage() {
    const map = new Map<string, string>();
    return {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, value: string) => void map.set(key, value),
    };
}

describe('activation guide funnel orchestration (#11610)', () => {
    beforeEach(() => {
        vi.stubGlobal('window', { localStorage: createStorage(), sessionStorage: createStorage() });
        captureEventInSafe.mockReset();
        flagState.activationGuide = true;
        session = { profileId: 'acct-1' };
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('reports step_complete when a seeded account completes a step', () => {
        seedActivationGuide('acct-1');

        completeActivationStep('engage');

        expect(captureEventInSafe).toHaveBeenCalledWith(EventId.ACTIVATION_GUIDE_STEP_COMPLETE, { step: 'engage' });
    });

    it('reports complete with the duration once both steps are done', () => {
        seedActivationGuide('acct-1');

        completeActivationStep('engage');
        completeActivationStep('prediction');

        expect(captureEventInSafe).toHaveBeenLastCalledWith(
            EventId.ACTIVATION_GUIDE_COMPLETE,
            expect.objectContaining({ duration_ms: expect.any(Number) }),
        );
    });

    it('stays quiet without a session, without a seed, on repeats and after dismissal', () => {
        // no session
        session = null;
        completeActivationStep('engage');
        expect(captureEventInSafe).not.toHaveBeenCalled();

        // seeded account, but the step already done: no repeat event
        session = { profileId: 'acct-1' };
        seedActivationGuide('acct-1');
        completeActivationStep('prediction');
        completeActivationStep('prediction');
        expect(captureEventInSafe).toHaveBeenCalledTimes(1);

        // an account that was never seeded (a returning visitor)
        session = { profileId: 'old' };
        completeActivationStep('engage');
        expect(captureEventInSafe).toHaveBeenCalledTimes(1);

        // dismissed: the funnel stays quiet even for real actions
        session = { profileId: 'acct-1' };
        dismissActivationGuide('acct-1');
        completeActivationStep('engage');
        expect(captureEventInSafe).toHaveBeenCalledTimes(1);
    });

    it('counts a like as the engage step, but not an unlike', async () => {
        seedActivationGuide('acct-1');

        await capturePostActionEvent('like', { source: Source.Bsky } as never);
        expect(captureEventInSafe).toHaveBeenCalledWith(EventId.BSKY_POST_LIKE_SUCCESS, {});
        expect(captureEventInSafe).toHaveBeenCalledWith(EventId.ACTIVATION_GUIDE_STEP_COMPLETE, { step: 'engage' });

        captureEventInSafe.mockReset();
        seedActivationGuide('acct-2');
        session = { profileId: 'acct-2' };

        await capturePostActionEvent('unlike', { source: Source.Bsky } as never);
        expect(captureEventInSafe).toHaveBeenCalledWith(EventId.BSKY_POST_UNLIKE_SUCCESS, {});
        expect(captureEventInSafe).not.toHaveBeenCalledWith(EventId.ACTIVATION_GUIDE_STEP_COMPLETE, expect.anything());
    });

    it('stays silent while the guide is switched off, even for an account seeded before', async () => {
        seedActivationGuide('acct-1');
        flagState.activationGuide = false;

        completeActivationStep('engage');
        completeActivationStep('prediction');

        // the action itself is still reported; only the guide funnel is muted
        await capturePostActionEvent('like', { source: Source.Bsky } as never);
        expect(captureEventInSafe).toHaveBeenCalledTimes(1);
        expect(captureEventInSafe).toHaveBeenCalledWith(EventId.BSKY_POST_LIKE_SUCCESS, {});
        expect(captureEventInSafe).not.toHaveBeenCalledWith(EventId.ACTIVATION_GUIDE_STEP_COMPLETE, expect.anything());
        expect(captureEventInSafe).not.toHaveBeenCalledWith(EventId.ACTIVATION_GUIDE_COMPLETE, expect.anything());
    });
});
