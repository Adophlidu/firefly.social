'use client';

import { Source } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';
import { useAsyncFn } from 'react-use';

import { ClickableButton } from '@/components/ClickableButton.js';
import { openLoginModal } from '@/controllers/openLoginModal.js';
import { enqueueMessageFromError } from '@/helpers/enqueueMessage.js';
import type { TwitterSession } from '@/providers/twitter/Session.js';
import { removeAccountsByProfiles } from '@/services/account.js';
import { useTwitterProfileStore } from '@/store/useProfileStore/useTwitterProfileStore.js';

// The X (Twitter) developer-account app key that was rotated out; sessions still carrying it need to reconnect.
const LEGACY_TWITTER_CONSUMER_KEY = 'SQHSTmHDUZ3TkOiEAIzEbJsJC'; // cG1iCHvWUr8nwiqN43kY1QFXw

function hasStaleTwitterConsumerKey(consumerKey: string | undefined) {
    return consumerKey === LEGACY_TWITTER_CONSUMER_KEY;
}

export const TwitterDeveloperAccountBanner = memo(function TwitterDeveloperAccountBanner() {
    const currentProfile = useTwitterProfileStore.use.currentProfile();
    const currentProfileSession = useTwitterProfileStore.use.currentProfileSession() as TwitterSession | null;

    const [{ loading }, reconnect] = useAsyncFn(async () => {
        if (!currentProfile) return;

        try {
            await removeAccountsByProfiles([currentProfile]);
            openLoginModal({ source: Source.Twitter });
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to reconnect X</Trans>);
        }
    }, [currentProfile]);

    const isStale = hasStaleTwitterConsumerKey(currentProfileSession?.payload.consumerKey);

    if (!isStale || !currentProfile) return null;

    return (
        <div className="flex w-full items-center justify-center gap-3 bg-warn px-4 py-2 text-sm font-medium text-white">
            <span>
                <Trans>Your X connection needs to be renewed.</Trans>
            </span>
            <ClickableButton
                className="shrink-0 rounded-full bg-white/20 px-3 py-1 disabled:cursor-wait"
                loading={loading}
                onClick={reconnect}
            >
                <Trans>Reconnect X</Trans>
            </ClickableButton>
        </div>
    );
});
