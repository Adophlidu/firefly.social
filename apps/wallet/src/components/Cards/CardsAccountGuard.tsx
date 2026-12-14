import { UserRejectionError } from '@dimensiondev/utils/error';
import { Trans } from '@lingui/react/macro';
import { memo, type PropsWithChildren, useCallback, useState } from 'react';

import { CardsConnectGuide } from '#/components/Cards/CardsConnectGuide.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { useEnsureRenaissAccount } from '#/hooks/cards/useEnsureRenaissAccount.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';

interface Props {
    onBack?: () => void;
}

/**
 * Renders the Cards routes only once the user's Cards account is ready, like `PerpsAccountModeGuard`
 * for Perps. Before that: a loading panel while the account is read, `CardsConnectGuide` with a
 * `Connect` action (createAccount with the payment PIN, polled to `ready`; the account then lands
 * in the `useRenaissAccount` cache and the children render) or, when the account cannot be read,
 * the same page with a retry.
 */
export const CardsAccountGuard = memo(function CardsAccountGuard({ children, onBack }: PropsWithChildren<Props>) {
    const account = useRenaissAccount();
    const { ensureAccount, status } = useEnsureRenaissAccount();
    const [connectError, setConnectError] = useState<unknown>(null);

    const connect = useCallback(async () => {
        setConnectError(null);
        try {
            await ensureAccount();
        } catch (error) {
            // A dismissed PIN prompt is not an error.
            if (error instanceof UserRejectionError) return;
            setConnectError(error);
        }
    }, [ensureAccount]);

    if (account.isReady) return children;

    const isConnecting = status === 'creating' || status === 'polling';
    if (isConnecting || account.isLoading) {
        return (
            <div className="flex min-h-0 w-full flex-1 flex-col bg-primaryBottom text-main">
                <NavigationBar onBack={onBack}>
                    <Trans>Cards</Trans>
                </NavigationBar>
                <LoadingPanel className="h-auto flex-1">
                    {isConnecting ? <Trans>Setting up your Cards account…</Trans> : null}
                </LoadingPanel>
            </div>
        );
    }

    if (account.isError) {
        return (
            <CardsConnectGuide
                error={<Trans>Unable to load your Cards account.</Trans>}
                actionLabel={<Trans>Try again</Trans>}
                onAction={() => void account.refetch()}
                onBack={onBack}
            />
        );
    }

    return (
        <CardsConnectGuide
            error={connectError ? <Trans>Unable to create your Cards account. Please try again.</Trans> : undefined}
            actionLabel={connectError ? <Trans>Try again</Trans> : <Trans>Connect</Trans>}
            onAction={() => void connect()}
            onBack={onBack}
        />
    );
});
