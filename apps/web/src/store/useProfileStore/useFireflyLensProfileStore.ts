'use client';

import { AsyncStatus, Source } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';

import { createSelectors } from '#/helpers/createSelector.js';
import { SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { fireflyLensSessionHolder } from '#/providers/firefly-lens/SessionHolder.js';
import { getLensProfileById } from '#/providers/lens/getLensProfileById.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { ensureFireflyLensSessionInStore } from '#/services/ensureFireflyLensSessionInStore.js';
import { createProfileState, customSelectors } from '#/store/useProfileStore/createProfileState.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

function waitForFireflyProfileHydration(): Promise<void> {
    if (useFireflyProfileStore.persist.hasHydrated()) return Promise.resolve();

    return new Promise((resolve) => {
        const unsubscribe = useFireflyProfileStore.persist.onFinishHydration(() => {
            unsubscribe();
            resolve();
        });

        // Hydration may have completed between the first check and subscription.
        if (useFireflyProfileStore.persist.hasHydrated()) {
            unsubscribe();
            resolve();
        }
    });
}

const state = createProfileState(
    {
        refreshProfile: (profile: Profile) =>
            getLensProfileById(profile.profileId).then((p) => ({ ...p, profileSource: Source.FireflyLens })),
        refreshSession: () => fireflyLensSessionHolder.refreshSession(),
    },
    {
        name: 'firefly-lens-state',
        onRehydrateStorage: () => async (state) => {
            if (!bom.window || !state) return;

            state.upgrade();
            let expectedTransition = fireflyLensSessionHolder.transitionGeneration;
            const isTransitionCurrent = () => fireflyLensSessionHolder.transitionGeneration === expectedTransition;

            try {
                state.__setStatus__(AsyncStatus.Pending);
                await waitForFireflyProfileHydration();
                if (!isTransitionCurrent()) return;
                if (!fireflySessionHolder.session) {
                    state.clear();
                    expectedTransition += 1;
                    fireflyLensSessionHolder.removeSession();
                    return;
                }

                await ensureFireflyLensSessionInStore(state, isTransitionCurrent);
                if (!isTransitionCurrent()) return;
                if (!fireflySessionHolder.session) {
                    state.clear();
                    expectedTransition += 1;
                    fireflyLensSessionHolder.removeSession();
                    return;
                }

                const currentSession = state.currentProfileSession as FireflyLensSession | null;
                if (currentSession) {
                    expectedTransition += 1;
                    await fireflyLensSessionHolder.resumeSession(currentSession);
                }
            } catch (error) {
                if (!(error instanceof SessionTransitionSupersededError)) throw error;
            } finally {
                if (isTransitionCurrent()) state.__setStatus__(AsyncStatus.Idle);
            }
        },
    },
);

export const useFireflyLensProfileStore = createSelectors(state, customSelectors);
