'use client';

import { AsyncStatus, Source } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';

import { FetchError } from '#/constants/error.js';
import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { createSelectors } from '#/helpers/createSelector.js';
import type { FireflySession } from '#/providers/firefly/Session.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { createProfileState, customSelectors } from '#/store/useProfileStore/createProfileState.js';

const state = createProfileState(
    {},
    {
        name: 'firefly-state',
        onRehydrateStorage: () => async (state) => {
            if (!bom.window || !state) return;

            const session = state.currentProfileSession;
            // Keep Idle while revalidating a persisted session so mounted feeds stay on
            // their streamed data; only a cookie-only restore shows the loading indicator.
            if (!session) state.__setStatus__(AsyncStatus.Pending);

            try {
                if (session) {
                    await fireflySessionHolder.resumeSession(session as FireflySession);

                    state.updateCurrentAccount({
                        profile: createDummyProfile(Source.Farcaster),
                        session,
                    });
                } else {
                    state.clear();
                }
            } catch (error) {
                if (error instanceof FetchError) return;
                state.clear();
            } finally {
                state.__setStatus__(AsyncStatus.Idle);
            }
        },
    },
);

export const useFireflyProfileStore = createSelectors(state, customSelectors);
