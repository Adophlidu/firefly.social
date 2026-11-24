'use client';

import HypeliquidIcon from '@dimensiondev/assets/brands/hyperliquid.svg';
import { formatPerpsPnl } from '@dimensiondev/perps-core/utils';
import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { formatPerpsAccountBalance } from '#/components/Perps/formatPerpsAccountBalance.js';
import { useHyperliquidProfileAccount } from '#/components/Perps/useHyperliquidProfileAccount.js';
import { Link } from '#/esm/Link.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';

interface HyperliquidProfileCardProps {
    address: string;
}

/**
 * Profile card, linking to the Perps profile page, showing a wallet's Hyperliquid Portfolio and
 * unrealized PnL. Reads directly from Hyperliquid's public endpoints via
 * {@link useHyperliquidProfileAccount}, so it needs no auth or
 * PerpsClientProvider. Values match the perps account page in apps/wallet;
 * see that hook for the computation. Display trims trailing zeros so the
 * digits match the sibling Polymarket card on the same page (FW-8238).
 *
 * Only renders for wallets that actually have Hyperliquid activity
 * (account value > 0 or at least one open position); returns null otherwise
 * to avoid a $0 card on every wallet.
 */
export const HyperliquidProfileCard = memo<HyperliquidProfileCardProps>(function HyperliquidProfileCard({ address }) {
    const { accountValue, unrealizedPnl, isLoading, hasActivity } = useHyperliquidProfileAccount(address);

    // Hide while loading / on error / for wallets with no Hyperliquid activity.
    if (isLoading || !hasActivity) return null;

    return (
        <Link
            href={RouteResolver.perpsProfile(address)}
            className="flex flex-col gap-3 rounded-xl bg-bg p-3 transition-colors hover:bg-lightBg md:flex-row"
        >
            <div className="flex min-w-0 flex-1 shrink-0 items-center gap-2 text-main">
                <HypeliquidIcon width={32} height={32} className="shrink-0 text-[#00C2A8]" />
                <div className="flex h-9 min-w-0 flex-1 flex-col items-start">
                    <div className="w-full shrink-0 truncate text-sm font-semibold">
                        <Trans>Hyperliquid</Trans>
                    </div>
                    <div className="flex items-center text-small font-medium text-second">
                        {formatAddressEthereum(address, 4, 2)}
                        <CopyTextButton
                            className="ml-2 text-second"
                            text={address}
                            data-prevent-progress
                            onClick={(event) => {
                                // The card is a link; copying must not open the Perps profile.
                                event.preventDefault();
                                event.stopPropagation();
                            }}
                        />
                    </div>
                </div>
            </div>
            <div className="flex min-w-0 flex-1 shrink-0 justify-between gap-3 pl-10 md:pl-0">
                <div className="flex h-9 flex-1 shrink-0 flex-col items-start justify-between gap-1">
                    <div className="text-xs text-second">
                        <Trans>Portfolio</Trans>
                    </div>
                    <div className="text-sm font-semibold text-main">
                        {removeTrailingZeros(formatPerpsAccountBalance(accountValue))}
                    </div>
                </div>
                <div className="flex h-9 flex-1 shrink-0 flex-col items-end justify-between gap-1">
                    <div className="text-xs text-second">
                        <Trans>Unrealized PnL</Trans>
                    </div>
                    <div className={unrealizedPnl.isNegative() ? 'text-danger' : 'text-success'}>
                        <span className="text-sm font-semibold">
                            {removeTrailingZeros(formatPerpsPnl(unrealizedPnl))}
                        </span>
                    </div>
                </div>
            </div>
        </Link>
    );
});
