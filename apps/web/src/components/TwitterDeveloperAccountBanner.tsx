'use client';

import { Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { openLoginModal } from '#/controllers/openLoginModal.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import type { TwitterSession } from '#/providers/twitter/Session.js';
import { removeAccountsByProfiles } from '#/services/account.js';
import { useTwitterProfileStore } from '#/store/useProfileStore/useTwitterProfileStore.js';

// The X (Twitter) developer-account app key that was rotated out; sessions still carrying it need to reconnect.
const LEGACY_TWITTER_CONSUMER_KEY = 'cG1iCHvWUr8nwiqN43kY1QFXw'; // new: SQHSTmHDUZ3TkOiEAIzEbJsJC

function hasStaleTwitterConsumerKey(consumerKey: string | undefined) {
    return consumerKey === LEGACY_TWITTER_CONSUMER_KEY;
}

interface TwitterDeveloperAccountBannerProps {
    className?: string;
}

export const TwitterDeveloperAccountBanner = memo(function TwitterDeveloperAccountBanner({
    className,
}: TwitterDeveloperAccountBannerProps) {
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
        <div
            className={classNames(
                'relative z-50 flex w-full items-start gap-3 rounded-2xl bg-warn p-4 text-sm font-bold text-white',
                className,
            )}
        >
            <InfoCircleIcon variant="filled" className="mt-0.5 size-5 shrink-0 text-white" />
            <div>
                <Trans>
                    Your X session needs to be refreshed. Please{' '}
                    <ClickableButton
                        className="underline disabled:cursor-wait"
                        loading={loading}
                        loadingSize={14}
                        onClick={reconnect}
                    >
                        reconnect
                    </ClickableButton>{' '}
                    again before Aug 15.
                </Trans>
            </div>
        </div>
    );
});
