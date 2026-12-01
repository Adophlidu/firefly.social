'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { useFireflyLensProfile } from '#/hooks/useFireflyLensProfile.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { activateFireflyLensAccount } from '#/services/activateFireflyLensAccount.js';

/**
 * Renders `children` (a Take composer) once the Firefly Lens account exists,
 * nothing while it loads, and otherwise a prompt that signs the user in to
 * Firefly or creates the account.
 */
export const FireflyLensGate = memo(function FireflyLensGate({ children }: { children: ReactNode }) {
    const { profile, loading } = useFireflyLensProfile();
    const isLogin = useIsLoginFirefly();

    const [{ loading: activating }, activate] = useAsyncFn(async () => {
        try {
            await activateFireflyLensAccount();
        } catch (error) {
            enqueueErrorMessage(<Trans>Failed to log in to your Firefly Lens account.</Trans>, { error });
        }
    }, []);

    if (profile) return <>{children}</>;
    if (loading) return null;

    return (
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
            <p className="min-w-0 flex-1 text-[15px] leading-5 text-secondary">
                <Trans>Log in to your Firefly Lens account to join Takes.</Trans>
            </p>
            <ActionButton
                size="sm"
                className="shrink-0 px-4"
                loading={activating}
                onClick={() => (isLogin ? activate() : openLoginModalWithGuard())}
            >
                <Trans>Log in</Trans>
            </ActionButton>
        </div>
    );
});
