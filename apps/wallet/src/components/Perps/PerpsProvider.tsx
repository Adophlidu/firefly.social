import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { createPerpsClient } from '@dimensiondev/perps-core';
import { PerpsClientProvider } from '@dimensiondev/perps-react';
import { useAtomValue } from 'jotai';
import { type PropsWithChildren, useEffect, useMemo } from 'react';

import { usePrefetchPerpsAccountGate } from '#/hooks/perps/usePrefetchPerpsAccountGate.js';
import { evmWalletAddressAtom } from '#/store/embeddedWallets.js';

/**
 * Warms the Perps entry checks as soon as the embedded wallet address is known (before Privy finishes
 * connecting), so opening Perps from the wallet or the web app does not wait on them.
 */
function PerpsAccountGatePrefetch() {
    usePrefetchPerpsAccountGate(useAtomValue(evmWalletAddressAtom));
    return null;
}

export function PerpsProvider({ children }: PropsWithChildren) {
    const client = useMemo(() => createPerpsClient(), []);

    useEffect(() => {
        return () => {
            void client.close();
        };
    }, [client]);

    return (
        <PerpsClientProvider client={client}>
            {envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled ? <PerpsAccountGatePrefetch /> : null}
            {children}
        </PerpsClientProvider>
    );
}
