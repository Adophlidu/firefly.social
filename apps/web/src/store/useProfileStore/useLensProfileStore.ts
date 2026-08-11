'use client';

import { AsyncStatus, Source } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';

import type { CustomSelectors } from '#/helpers/createSelector.js';
import { createSelectors } from '#/helpers/createSelector.js';
import { isInternalLensHandle } from '#/helpers/isInternalLensHandle.js';
import { getLensProfileByHandle } from '#/providers/lens/getLensProfileByHandle.js';
import type { LensSession } from '#/providers/lens/Session.js';
import { lensSessionHolder } from '#/providers/lens/SessionHolder.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { ensureProfileSessionInStore } from '#/services/ensureProfileSessionInStore.js';
import { createProfileState, customSelectors, type ProfileState } from '#/store/useProfileStore/createProfileState.js';

// One-time purge, per FW-8032: `lens-state` may still carry the auto-registered
// `ff-<uid>` account from before it got its own store (see
// docs/adr/0003-standalone-firefly-lens-account.md). Never re-added going
// forward, but existing local state needs cleaning up.
function purgeInternalLensAccount(state: ProfileState) {
    const hasInternalAccount = state.accounts.some((x) => isInternalLensHandle(x.profile.handle));
    if (hasInternalAccount) {
        state.updateAccounts(state.accounts.filter((x) => !isInternalLensHandle(x.profile.handle)));
    }
    if (state.currentProfile && isInternalLensHandle(state.currentProfile.handle)) {
        state.resetCurrentAccount();
    }
}

// Permanent defensive filter (belt-and-braces alongside the purge above) so the
// internal account can never surface via `.use.accounts()` / `.use.currentProfile()`,
// the accessors every Lens UI surface (Compose, Timeline, Settings, My Account,
// Notification) reads through.
const lensCustomSelectors: CustomSelectors<ProfileState> = {
    ...customSelectors,
    accounts: (state) => state.accounts.filter((x) => !isInternalLensHandle(x.profile.handle)),
    currentProfile: (state) => {
        const profile = customSelectors.currentProfile!(state);
        return profile && !isInternalLensHandle(profile.handle) ? profile : null;
    },
};

const state = createProfileState(
    {
        refreshProfile: (profile: Profile) => getLensProfileByHandle(profile.handle),
        refreshSession: () => lensSessionHolder.refreshSession(),
    },
    {
        name: 'lens-state',
        onRehydrateStorage: () => async (state) => {
            if (!bom.window || !state) return;

            state.upgrade();
            purgeInternalLensAccount(state);

            try {
                state.__setStatus__(AsyncStatus.Pending);
                await ensureProfileSessionInStore(Source.Lens, state);

                const currentSession = state.currentProfileSession as LensSession | null;
                if (currentSession) {
                    await lensSessionHolder.resumeSession(currentSession);
                }
            } finally {
                state.__setStatus__(AsyncStatus.Idle);
            }
        },
    },
);

export const useLensProfileStore = createSelectors(state, lensCustomSelectors);
