'use client';

import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

export const NoAvailableWallet = memo(function NoAvailableWallet() {
    return (
        <div className="flex flex-col items-center px-4 py-8 text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-bg text-second">
                <WalletIcon width={32} height={32} />
            </div>
            <p className="mt-4 text-sm leading-5 text-second">
                <Trans>Sorry, there is no wallet address available for tipping.</Trans>
            </p>
        </div>
    );
});
