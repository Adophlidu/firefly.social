import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import type { ErrorPageProps } from '@dimensiondev/types';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { isRunningInIframe } from '@dimensiondev/utils/isRunningInIframe';
import { Trans } from '@lingui/react/macro';
import { useEffect } from 'react';

// Kept in sync with the host subscriber in apps/web/src/components/FireflyWallet.tsx.
const WALLET_ERROR_NOTIFY_TYPE = 'wallet-error';

export function GlobalError({ reset }: ErrorPageProps) {
    useEffect(() => {
        if (!isRunningInIframe()) return;
        // Notify the host (apps/web) that the embedded wallet has crashed so it can
        // auto-reload this iframe when the page regains focus or the wallet is expanded.
        iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
            type: WALLET_ERROR_NOTIFY_TYPE,
        });
    }, []);

    return (
        <div className="flex w-full flex-1 flex-col">
            <LoadErrorFallback fill message={<Trans>Failed to load</Trans>} onRetry={() => reset()} />
        </div>
    );
}
