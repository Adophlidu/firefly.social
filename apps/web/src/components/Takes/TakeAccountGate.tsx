'use client';

import { Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { openLoginModal, openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import { useFireflyLensProfile } from '#/hooks/useFireflyLensProfile.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { logger } from '#/libs/Logger.js';
import { autoLoginLensAccounts } from '#/providers/lens/autoLoginLensAccounts.js';

/**
 * Renders `children` (a Take composer) once the user has a Lens account to
 * publish from (the Firefly Lens account or their own), nothing while the
 * Firefly Lens account loads, and otherwise a prompt to log in to Lens.
 */
export const TakeAccountGate = memo(function TakeAccountGate({ children }: { children: ReactNode }) {
    const { profile: fireflyLensProfile, loading } = useFireflyLensProfile();
    const lensProfile = useCurrentProfile(Source.Lens);
    const isLogin = useIsLoginFirefly();

    // Log in silently through the Privy wallet first; only without a Lens account there, ask the user.
    const [{ loading: loggingIn }, logIn] = useAsyncFn(async () => {
        try {
            const accounts = await autoLoginLensAccounts();
            if (accounts?.length) return;
        } catch (error) {
            logger.warn('Failed to log in to Lens with Privy.', error);
        }
        openLoginModal({ source: Source.Lens });
    }, []);

    if (fireflyLensProfile || lensProfile) return <>{children}</>;
    if (loading) return null;

    return (
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
            <p className="min-w-0 flex-1 text-[15px] leading-5 text-secondary">
                <Trans>Log in to join Takes.</Trans>
            </p>
            <ActionButton
                size="sm"
                className="shrink-0 px-4"
                loading={loggingIn}
                onClick={() => (isLogin ? logIn() : openLoginModalWithGuard())}
            >
                <Trans>Log in</Trans>
            </ActionButton>
        </div>
    );
});
