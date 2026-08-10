'use client';

import { NoAvailableWallet as GenericNoAvailableWallet } from '@dimensiondev/ui/NoAvailableWallet';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

export const NoAvailableWallet = memo(function NoAvailableWallet() {
    return (
        <GenericNoAvailableWallet>
            <Trans>Sorry, there is no wallet address available for tipping.</Trans>
        </GenericNoAvailableWallet>
    );
});
