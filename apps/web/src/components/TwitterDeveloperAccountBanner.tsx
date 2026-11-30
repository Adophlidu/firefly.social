'use client';

import { Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { Alert, AlertDescription } from '@dimensiondev/ui/Alert';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { openLoginModal } from '#/controllers/openLoginModal.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import type { TwitterSession } from '#/providers/twitter/Session.js';
import { removeAccountsByProfiles } from '#/services/account.js';
import { useTwitterProfileStore } from '#/store/useProfileStore/useTwitterProfileStore.js';

// X (Twitter) developer-account app keys that were rotated out; sessions still carrying one need to reconnect.
const LEGACY_TWITTER_CONSUMER_KEYS = new Set(['cG1iCHvWUr8nwiqN43kY1QFXw', 'SQHSTmHDUZ3TkOiEAIzEbJsJC']);

function hasStaleTwitterConsumerKey(consumerKey: string | undefined) {
    return !!consumerKey && LEGACY_TWITTER_CONSUMER_KEYS.has(consumerKey);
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
        <Alert variant="warn" className={cn('relative z-50', className)}>
            <InfoCircleIcon />
            <AlertDescription>
                <Trans>
                    Your X session needs to be refreshed. Please{' '}
                    <ClickableButton
                        className="font-semibold text-main underline underline-offset-2 disabled:cursor-wait"
                        loading={loading}
                        loadingSize="sm"
                        onClick={reconnect}
                    >
                        reconnect
                    </ClickableButton>{' '}
                    again before Aug 15.
                </Trans>
            </AlertDescription>
        </Alert>
    );
});
