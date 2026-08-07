'use client';

import HypeliquidIcon from '@dimensiondev/assets/brands/hyperliquid.svg';
import { createPerpsClient } from '@dimensiondev/perps-core';
import { formatPerpsPnl } from '@dimensiondev/perps-core/utils';
import { perpsAccountQueryOptions, type PerpsAddress } from '@dimensiondev/perps-react';
import { formatAddressEthereum, isValidAddressEthereum } from '@dimensiondev/web3/utils';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, useEffect, useMemo } from 'react';

import { CopyTextButton } from '#/components/CopyTextButton.js';
import { formatPerpsAccountBalance } from '#/components/Perps/formatPerpsAccountBalance.js';
import { STALE_TIMES } from '#/constants/query.js';

interface HyperliquidProfileCardProps {
    address: string;
}

/**
 * Non-clickable profile card showing a wallet's Hyperliquid account total
 * funds and unrealized PnL. Reads directly from Hyperliquid's public
 * `clearinghouseState` endpoint, so it needs no auth or PerpsClientProvider.
 *
 * Only renders for EVM wallets that actually have Hyperliquid activity
 * (account value > 0 or at least one open position); returns null otherwise
 * to avoid a $0 card on every wallet.
 */
export const HyperliquidProfileCard = memo<HyperliquidProfileCardProps>(function HyperliquidProfileCard({ address }) {
    // Self-contained read-only client — the profile page has no PerpsClientProvider.
    const client = useMemo(() => createPerpsClient(), []);
    useEffect(() => {
        return () => {
            void client.close();
        };
    }, [client]);

    const isEvm = isValidAddressEthereum(address);
    const { data, isLoading } = useQuery({
        ...perpsAccountQueryOptions(client, address as PerpsAddress),
        enabled: isEvm,
        staleTime: STALE_TIMES.MINUTE_5,
    });

    const accountValue = Number(data?.marginSummary?.accountValue ?? 0);
    const assetPositions = data?.assetPositions ?? [];
    const unrealizedPnl = assetPositions.reduce((sum, p) => sum + Number(p.position.unrealizedPnl ?? 0), 0);
    const hasNonZeroPosition = assetPositions.some((p) => Number(p.position.szi ?? 0) !== 0);

    // Hide while loading / on error / for wallets with no Hyperliquid activity.
    if (!isEvm || isLoading || !data || (accountValue <= 0 && !hasNonZeroPosition)) return null;

    return (
        <div className="flex flex-col gap-3 rounded-xl bg-primaryBottom p-3 md:flex-row">
            <div className="flex min-w-0 flex-1 shrink-0 items-center gap-2 text-main">
                <HypeliquidIcon width={32} height={32} className="shrink-0 text-[#00C2A8]" />
                <div className="flex h-9 min-w-0 flex-1 flex-col items-start">
                    <div className="w-full shrink-0 truncate text-sm font-semibold">
                        <Trans>Hyperliquid</Trans>
                    </div>
                    <div className="flex items-center text-[13px] font-medium text-second">
                        {formatAddressEthereum(address, 4, 2)}
                        <CopyTextButton className="ml-2 text-second" size={14} text={address} />
                    </div>
                </div>
            </div>
            <div className="flex min-w-0 flex-1 shrink-0 justify-between gap-3 pl-10 md:pl-0">
                <div className="flex h-9 flex-1 shrink-0 flex-col items-start justify-between gap-1">
                    <div className="text-xs text-second">
                        <Trans>Portfolio</Trans>
                    </div>
                    <div className="text-sm font-semibold text-main">
                        {formatPerpsAccountBalance(data.marginSummary?.accountValue)}
                    </div>
                </div>
                <div className="flex h-9 flex-1 shrink-0 flex-col items-end justify-between gap-1">
                    <div className="text-xs text-second">
                        <Trans>Unrealized PnL</Trans>
                    </div>
                    <div className={unrealizedPnl < 0 ? 'text-danger' : 'text-success'}>
                        <span className="text-sm font-semibold">{formatPerpsPnl(unrealizedPnl)}</span>
                    </div>
                </div>
            </div>
        </div>
    );
});
