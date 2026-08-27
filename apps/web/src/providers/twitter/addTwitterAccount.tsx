'use client';

import { Source } from '@dimensiondev/enums';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { Trans } from '@lingui/react/macro';

import { enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { TwitterSession } from '#/providers/twitter/Session.js';
import type { SessionPayload } from '#/providers/twitter/SessionPayload.js';
import { twitterSocialMediaProxy } from '#/providers/twitter/SocialMedia.js';
import { addAccount } from '#/services/account.js';
import { bindOrRestoreFireflySession } from '#/services/bindOrRestoreFireflySession.js';

export async function addTwitterAccount(sessionPayload: SessionPayload, isNew = false, signal?: AbortSignal) {
    signal?.throwIfAborted();
    const profile = sessionPayload ? await twitterSocialMediaProxy.getProfileById(sessionPayload.clientId) : null;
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

    const session = TwitterSession.from(profile.profileId, sessionPayload);
    const fireflySession = isNew ? await bindOrRestoreFireflySession(session, signal) : undefined;
    signal?.throwIfAborted();

    await addAccount(
        {
            profile,
            session,
            fireflySession,
        },
        {
            skipBelongsToCheck: !isNew,
            skipResumeFireflyAccounts: !isNew,
            skipResumeFireflySession: !isNew,
            skipSyncAccounts: !isNew,
            signal,
        },
    );
    signal?.throwIfAborted();

    if (isNew) {
        enqueueSuccessMessage(<Trans>Your {resolveSourceName(Source.Twitter)} account is now connected.</Trans>);
    }
}
