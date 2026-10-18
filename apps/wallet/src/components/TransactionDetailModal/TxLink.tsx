import { cn } from '@dimensiondev/utils/cn';
import { runInSafe } from '@dimensiondev/utils/runInSafe';
import { getBlockExplorersURL } from '@dimensiondev/web3/utils/getBlockExplorersURL';
import { type PropsWithChildren, useMemo } from 'react';

import { bedStead } from '#/fonts/bedStead/index.js';

interface TxLinkProps extends PropsWithChildren {
    chainId: number;
    hash: string;
}

export function TxLink({ chainId, hash, children }: TxLinkProps) {
    const txLink = useMemo(() => runInSafe(() => getBlockExplorersURL(chainId, hash, 'tx')), [chainId, hash]);

    if (txLink) {
        return (
            <a
                target="_blank"
                rel="noopener noreferrer"
                href={txLink}
                className={cn('flex items-center gap-1 text-sm font-medium text-highlight', bedStead.className)}
            >
                {hash.slice(0, 6)}...{hash.slice(-4)}
                {children}
            </a>
        );
    }

    return (
        <span className={cn('flex items-center gap-1 text-sm font-medium text-highlight', bedStead.className)}>
            {hash.slice(0, 6)}...{hash.slice(-4)}
            {children}
        </span>
    );
}
