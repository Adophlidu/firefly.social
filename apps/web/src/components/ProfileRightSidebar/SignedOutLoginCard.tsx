'use client';

import { Source, type ThirdPartySource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { SignInCard, type SignInCardOption } from '@dimensiondev/ui/signed-out/SignInCard';
import { t } from '@lingui/core/macro';
import { memo, useState } from 'react';

import { openLoginModal } from '#/controllers/openLoginModal.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { startThirdPartyAuth } from '#/services/startThirdPartyAuth.js';

const OPTION_SOURCES = {
    google: Source.Google,
    apple: Source.Apple,
    email: Source.Email,
} as const satisfies Record<SignInCardOption, ThirdPartySource>;

/**
 * Wires the shared sign-in card to Firefly's flows. Every option signs in on the current page:
 * Google and Apple come back to this URL, and Email opens in a modal.
 */
export const SignedOutLoginCard = memo(function SignedOutLoginCard() {
    const [pendingOption, setPendingOption] = useState<SignInCardOption>();

    const [, signIn] = useAsyncFn(async (option: SignInCardOption) => {
        const source = OPTION_SOURCES[option];
        setPendingOption(option);
        try {
            await startThirdPartyAuth(source, { noBackButton: true });
        } catch (error) {
            const name = resolveSourceName(source);
            enqueueMessageFromError(error, t`Failed to connect on ${name}`);
        } finally {
            setPendingOption(undefined);
        }
    }, []);

    return (
        <SignInCard
            loadingOption={pendingOption}
            onGoogle={() => signIn('google')}
            onApple={() => signIn('apple')}
            onEmail={() => signIn('email')}
            onMoreOptions={() => openLoginModal()}
        />
    );
});
