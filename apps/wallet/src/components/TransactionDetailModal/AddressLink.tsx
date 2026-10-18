import { cn } from '@dimensiondev/utils/cn';
import { runInSafe } from '@dimensiondev/utils/runInSafe';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { getBlockExplorersURL } from '@dimensiondev/web3/utils/getBlockExplorersURL';
import { useMemo } from 'react';

import { bedStead } from '#/fonts/bedStead/index.js';

export function AddressLink({ chainId, address }: { chainId: number; address: string }) {
    const addressLink = useMemo(
        () => runInSafe(() => getBlockExplorersURL(chainId, address, 'address')),
        [chainId, address],
    );

    if (addressLink) {
        return (
            <a
                href={addressLink}
                target="_blank"
                rel="noopener noreferrer"
                className={cn('text-sm font-medium text-highlight', bedStead.className)}
            >
                {formatAddress(address, 4)}
            </a>
        );
    }

    return (
        <span className={cn('text-sm font-medium text-highlight', bedStead.className)}>
            {formatAddress(address, 4)}
        </span>
    );
}
