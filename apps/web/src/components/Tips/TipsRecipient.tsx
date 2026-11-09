'use client';

import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { useTipsStore } from '#/store/useTipsStore.js';

export const TipsRecipient = memo(function TipsRecipient() {
    const { recipient } = useTipsStore();

    if (!recipient) return null;

    return (
        <p className="flex min-w-0 justify-center gap-1 text-small text-second">
            <Trans>To</Trans>
            <span className="truncate font-medium text-main">
                {recipient.ens || formatAddress(recipient.address, 6)}
            </span>
        </p>
    );
});
