'use client';

import { AsyncStatus, Source } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';

import { createSelectors } from '#/helpers/createSelector.js';
import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { fireflyLensSessionHolder } from '#/providers/firefly-lens/SessionHolder.js';
import { getLensProfileById } from '#/providers/lens/getLensProfileById.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { ensureFireflyLensSessionInStore } from '#/services/ensureFireflyLensSessionInStore.js';
import { createProfileState, customSelectors } from '#/store/useProfileStore/createProfileState.js';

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

            try {
                state.__setStatus__(AsyncStatus.Pending);
                await ensureFireflyLensSessionInStore(state);

                const currentSession = state.currentProfileSession as FireflyLensSession | null;
                if (currentSession) {
                    await fireflyLensSessionHolder.resumeSession(currentSession);
                }
            } finally {
                state.__setStatus__(AsyncStatus.Idle);
            }
        },
    },
);

export const useFireflyLensProfileStore = createSelectors(state, customSelectors);
