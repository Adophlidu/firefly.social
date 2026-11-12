'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import type { TokenAsset } from '@dimensiondev/types/firefly';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { visibleChains } from '@dimensiondev/web3/chains/eth';
import { solana } from '@dimensiondev/web3/chains/sol';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { compact, orderBy } from 'lodash-es';
import { memo, useMemo, useState } from 'react';

import { STALE_TIMES } from '#/constants/query.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';
import { getMultiChainTokenList } from '#/providers/firefly/endpoint/getMultiChainTokenList.js';

/** Same threshold the wallet uses before tucking a holding under "Show low-value assets". */
const LOW_VALUE_USD = 1;
const CHAIN_IDS = [...visibleChains.map((chain) => chain.id), solana.id];

function getUsdValue(token: TokenAsset) {
    return Number(token.tokenPrice) * Number(token.balance) || 0;
}

/** Holdings of the account's Firefly EVM + Solana wallets: crypto, or tokenized stocks. */
export const FireflyTokenList = memo(function FireflyTokenList({ stocks }: { stocks: boolean }) {
    const { evmAddress, solanaAddress } = useFireflyProfile();
    const addresses = compact([evmAddress, solanaAddress]);
    const [showLowValue, setShowLowValue] = useState(false);

    const { data = [], isLoading } = useQuery({
        // Shared by Crypto and Stocks: one fetch, split client-side.
        queryKey: ['firefly-profile', 'tokens', ...addresses.map((x) => x.toLowerCase())],
        enabled: addresses.length > 0,
        staleTime: STALE_TIMES.MINUTE_1,
        queryFn: () => getMultiChainTokenList(addresses, CHAIN_IDS),
    });

    const tokens = useMemo(
        () =>
            orderBy(
                data.filter((token) => !token.hide && !!token.isStockToken === stocks && Number(token.balance) > 0),
                getUsdValue,
                'desc',
            ),
        [data, stocks],
    );
    const visible = showLowValue ? tokens : tokens.filter((token) => getUsdValue(token) >= LOW_VALUE_USD);
    const hasLowValue = visible.length < tokens.length;

    if (isLoading) return <Loading />;
    if (!tokens.length) {
        return <NoResultsFallback size="md" message={stocks ? <Trans>No stocks</Trans> : <Trans>No tokens</Trans>} />;
    }

    return (
        <div className="flex flex-col px-6 pb-4">
            {visible.map((token) => (
                <div
                    key={`${token.chainIndex}:${token.tokenAddress}:${token.address}`}
                    className="flex items-center gap-3 py-3"
                >
                    <TokenIcon
                        chainId={Number(token.chainIndex)}
                        name={token.name}
                        icon={token.tokenLogoUrl}
                        size={40}
                    />
                    <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-sm font-bold text-main">{token.name}</span>
                        <span className="truncate font-mono text-xs text-second">
                            {formatPrice(token.balance)} {token.symbol}
                        </span>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-medium text-main">
                        ${formatPrice(getUsdValue(token), 2)}
                    </span>
                </div>
            ))}
            {hasLowValue || showLowValue ? (
                <button
                    type="button"
                    onClick={() => setShowLowValue((value) => !value)}
                    className="mt-2 inline-flex w-fit items-center gap-1 rounded-full bg-bg px-3 py-1.5 text-sm text-main hover:bg-lightBg"
                >
                    {showLowValue ? <Trans>Hide low-value assets</Trans> : <Trans>Show low-value assets</Trans>}
                    <ChevronDownIcon width={14} height={14} className={cn({ 'rotate-180': showLowValue })} />
                </button>
            ) : null}
        </div>
    );
});
