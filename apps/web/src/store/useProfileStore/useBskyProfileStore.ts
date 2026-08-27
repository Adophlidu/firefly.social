'use client';

import { AsyncStatus, Source } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { bom } from '@dimensiondev/utils/bom';

import { createSelectors } from '#/helpers/createSelector.js';
import { logger } from '#/libs/Logger.js';
import { getBskyProfileById } from '#/providers/bsky/getBskyProfileById.js';
import type { BskySession } from '#/providers/bsky/Session.js';
import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { ensureProfileSessionInStore } from '#/services/ensureProfileSessionInStore.js';
import { createProfileState, customSelectors } from '#/store/useProfileStore/createProfileState.js';

const state = createProfileState(
    {
        refreshProfile: (profile: Profile) => getBskyProfileById(profile.profileId),
    },
    {
        name: 'bsky-state',
        onRehydrateStorage: () => async (state) => {
            if (!bom.window || !state) return;

            state.upgrade();

            try {
                state.__setStatus__(AsyncStatus.Pending);
                await ensureProfileSessionInStore(Source.Bsky, state);

                const bskySession = state.currentProfileSession as BskySession | null;
                if (bskySession) {
                    await bskySessionHolder.resumeSession(bskySession);
                }
            } catch (error) {
                logger.error('[bsky store] failed to restore profile session');
                state.clear();
                bskySessionHolder.removeSession();
                captureException(ExceptionId.RUNTIME_ERROR, error, {
                    handler: 'useBskyProfileStore',
                    op: 'rehydrateSession',
                });
            } finally {
                state.__setStatus__(AsyncStatus.Idle);
            }
        },
    },
);

export const useBskyProfileStore = createSelectors(state, customSelectors);
