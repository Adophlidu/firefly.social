'use client';

import { Source } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { Trans } from '@lingui/react/macro';

import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { TwitterSession } from '#/providers/twitter/Session.js';
import type { SessionPayload } from '#/providers/twitter/SessionPayload.js';
import { twitterSocialMediaProxy } from '#/providers/twitter/SocialMedia.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { addAccount } from '#/services/account.js';
import { bindOrRestoreFireflySession } from '#/services/bindOrRestoreFireflySession.js';
import { restoreFireflySession } from '#/services/restoreFireflySession.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/**
 * The first X API call after the cookie-setting login. A stale session stalls here,
 * so callers keep it under the auth mutation deadline.
 */
export async function fetchTwitterAccountProfile(sessionPayload: SessionPayload, signal?: AbortSignal) {
    signal?.throwIfAborted();
    const profile = await twitterSocialMediaProxy.getProfileById(sessionPayload.clientId);
    signal?.throwIfAborted();
    if (!profile) throw new Error('Failed to fetch user profile');

    // hotfix for the missing verified badge
    await runInSafeAsync(async () => {
        if (profile.verified) return;

        const badges = await twitterSocialMediaProxy.getProfileBadges(profile);
        signal?.throwIfAborted();
        if (badges.length > 0) profile.verified = true;
    });
    signal?.throwIfAborted();
    return profile;
}

export async function addTwitterAccount(
    sessionPayload: SessionPayload,
    profile: Profile,
    isNew = false,
    signal?: AbortSignal,
) {
    signal?.throwIfAborted();
    const session = TwitterSession.from(profile.profileId, sessionPayload);
    // A returning X login without a Firefly session is a half-login left by a failed
    // bind; restore Firefly now instead of keeping an X-only state.
    const needsFirefly = isNew || !useFireflyProfileStore.getState().currentProfileSession;
    const fireflySession = needsFirefly ? await bindOrRestoreFireflySession(session, signal) : undefined;
    signal?.throwIfAborted();

    await addAccount(
        {
            profile,
            session,
            fireflySession,
        },
        {
            skipBelongsToCheck: !needsFirefly,
            skipResumeFireflyAccounts: !needsFirefly,
            skipResumeFireflySession: !needsFirefly,
            skipSyncAccounts: !needsFirefly,
            signal,
        },
    );
    signal?.throwIfAborted();

    if (isNew) {
        enqueueSuccessMessage(<Trans>Your {resolveSourceName(Source.Twitter)} account is now connected.</Trans>);
    }
}

export async function switchTwitterAccount(session: TwitterSession, profile: Profile) {
    const fireflySession = await restoreFireflySession(session);
    const done = await addAccount(
        {
            profile,
            session,
            fireflySession,
        },
        {
            forceOverwrite: true,
        },
    );
    if (done) {
        enqueueSuccessMessage(<Trans>Your {resolveSourceName(Source.Twitter)} account is now connected.</Trans>);
    }
    return done;
}
