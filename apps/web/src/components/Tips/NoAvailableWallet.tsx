'use client';

import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

export const NoAvailableWallet = memo(function NoAvailableWallet() {
    return (
        <NoResultsFallback
            size="md"
            icon={<WalletIcon />}
            message={<Trans>Sorry, there is no wallet address available for tipping.</Trans>}
        />
    );
});
