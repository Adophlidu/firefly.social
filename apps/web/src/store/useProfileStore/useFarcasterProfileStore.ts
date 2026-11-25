'use client';

import { AsyncStatus } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { bom } from '@dimensiondev/utils/bom';

import { createSelectors } from '#/helpers/createSelector.js';
import type { FarcasterSession } from '#/providers/farcaster/Session.js';
import { farcasterSessionHolder } from '#/providers/farcaster/SessionHolder.js';
import { getFarcasterProfileById } from '#/providers/firefly/farcaster-hub-v3/getFarcasterProfileById.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { createProfileState, customSelectors } from '#/store/useProfileStore/createProfileState.js';

const state = createProfileState(
    {
        refreshProfile: (profile: Profile) => getFarcasterProfileById(profile.profileId),
    },
    {
        name: 'farcaster-state',
        onRehydrateStorage: () => async (state) => {
            if (!bom.window || !state) return;

            state.upgrade();

            try {
                const persistedSession = state.currentProfileSession as FarcasterSession | null;
                // Keep Idle while a persisted session revalidates so mounted feeds stay
                // mounted; only a cookie-only restore shows the loading indicator.
                if (!persistedSession) state.__setStatus__(AsyncStatus.Pending);
                if (persistedSession) {
                    await farcasterSessionHolder.resumeSession(persistedSession);
                }
                if (state.currentProfile && state.currentProfile.isProUser === undefined) {
                    await state.refreshCurrentAccount();
                }
            } catch (error) {
                // Profile refresh is best-effort during hydration. A transient
                // network failure must not delete the persisted account/session.
                captureException(ExceptionId.RUNTIME_ERROR, error, {
                    handler: 'useFarcasterProfileStore',
                    op: 'rehydrateSession',
                });
            } finally {
                state.__setStatus__(AsyncStatus.Idle);
            }
        },
    },
);

export const useFarcasterProfileStore = createSelectors(state, customSelectors);
