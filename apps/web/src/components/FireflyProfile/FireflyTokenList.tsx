'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import type { TokenAsset } from '@dimensiondev/types/firefly';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { resolveTokenPageUrl } from '@dimensiondev/web3/resolvers/resolveTokenPageUrl';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { isNativeTokenAddress } from '@dimensiondev/web3/utils/isZeroAddress';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { compact, orderBy } from 'lodash-es';
import { memo, useMemo, useState } from 'react';

import { fireflyProfileTokensQueryOptions } from '#/components/FireflyProfile/hooks/useFireflyPortfolioValues.js';
import { useFireflyProfile } from '#/contexts/FireflyProfileContext.js';
import { Link } from '#/esm/Link.js';

/** Same threshold the wallet uses before tucking a holding under "Show low-value assets". */
const LOW_VALUE_USD = 1;

/**
 * Token page of a holding, as the wallet home links it: a contract token by chain + address
 * (a symbol is ambiguous across chains), a native token by symbol.
 */
function getTokenPageUrl(token: TokenAsset) {
    return resolveTokenPageUrl({
        identity: token.symbol,
        chainId: Number(token.chainIndex),
        address: isNativeTokenAddress(token.tokenAddress) ? undefined : token.tokenAddress,
    });
}

function getUsdValue(token: TokenAsset) {
    return Number(token.tokenPrice) * Number(token.balance) || 0;
}

/** The wallet's formats: crypto rows as its TokenItem, stock rows as its StocksTab. */
function formatUsdValue(value: number, stocks: boolean) {
    if (stocks) return formatTokenUSD(value, { minDisplay: 0.01 });
    const usd = formatPrice(value);
    return usd ? <>${renderShrankPrice(usd)}</> : '-';
}

/** The 24h price change as the design shows it: two decimals, no plus sign. Null when there is nothing to show. */
function formatPriceChange(change: string | undefined) {
    if (!change) return null;
    const percent = Number(change);
    if (!Number.isFinite(percent)) return null;
    // Round first: a move that rounds to 0.00% (or a "0" the backend sends for no quote) says nothing.
    const rounded = Number(percent.toFixed(2));
    if (rounded === 0) return null;
    return { text: `${rounded.toFixed(2)}%`, isLoss: rounded < 0 };
}

function TokenValue({ token, stocks }: { token: TokenAsset; stocks: boolean }) {
    const change = formatPriceChange(token.tokenPriceChange24h);
    return (
        <div className="flex shrink-0 flex-col items-end">
            <span className="text-[15px] font-semibold leading-[22px] text-main">
                {formatUsdValue(getUsdValue(token), stocks)}
            </span>
            {change ? (
                <span
                    className={cn('text-sm font-medium leading-5', change.isLoss ? 'text-[#FA4646]' : 'text-[#0CBB75]')}
                >
                    {change.text}
                </span>
            ) : null}
        </div>
    );
}

/** Holdings of the account's Firefly EVM + Solana wallets: crypto, or tokenized stocks. */
export const FireflyTokenList = memo(function FireflyTokenList({ stocks }: { stocks: boolean }) {
    const { evmAddress, solanaAddress } = useFireflyProfile();
    const addresses = compact([evmAddress, solanaAddress]);
    const [showLowValue, setShowLowValue] = useState(false);

    // Shared by Crypto, Stocks and the Portfolio cards: one fetch, split client-side.
    const { data = [], isLoading } = useQuery(fireflyProfileTokensQueryOptions(addresses));

    const tokens = useMemo(
        () =>
            orderBy(
                data.filter((token) => !token.hide && !!token.isStockToken === stocks && Number(token.balance) > 0),
                getUsdValue,
                'desc',
            ),
        [data, stocks],
    );
    const highValue = tokens.filter((token) => getUsdValue(token) >= LOW_VALUE_USD);
    // Like the wallet home: collapse only when both kinds exist, so an all-low-value list is never hidden.
    const canCollapse = highValue.length > 0 && highValue.length < tokens.length;
    const visible = canCollapse && !showLowValue ? highValue : tokens;

    if (isLoading) return <Loading />;
    if (!tokens.length) {
        return <NoResultsFallback size="md" message={stocks ? <Trans>No stocks</Trans> : <Trans>No tokens</Trans>} />;
    }

    return (
        <div className="flex flex-col px-6 pb-4 pt-3">
            {visible.map((token) => (
                <Link
                    key={`${token.chainIndex}:${token.tokenAddress}:${token.address}`}
                    href={getTokenPageUrl(token)}
                    className="-mx-6 flex items-center gap-3 px-6 py-3 hover:bg-[#F6F8FA] dark:hover:bg-bg"
                >
                    <TokenIcon
                        chainId={Number(token.chainIndex)}
                        name={token.name}
                        icon={token.tokenLogoUrl}
                        size={40}
                        badgeSize={14}
                        badgeClassName="!-bottom-0.5 !-right-0.5"
                    />
                    <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-col">
                            <span className="truncate text-[15px] font-semibold leading-[22px] text-main">
                                {token.name}
                            </span>
                            <span className="flex min-w-0 items-center gap-1 text-sm font-medium leading-5 text-[#868F97]">
                                <span className="truncate">{formatTokenItemAmount(token.balance)}</span>
                                <span className="shrink-0">{token.symbol}</span>
                            </span>
                        </div>
                        <TokenValue token={token} stocks={stocks} />
                    </div>
                </Link>
            ))}
            {canCollapse ? (
                <button
                    type="button"
                    onClick={() => setShowLowValue((value) => !value)}
                    className="inline-flex h-9 w-fit items-center gap-1.5 rounded-full bg-[#F6F8FA] px-3 text-[15px] font-medium leading-[22px] text-[#3E454B] hover:bg-lightBg dark:bg-bg dark:text-second"
                >
                    {showLowValue ? <Trans>Hide low-value assets</Trans> : <Trans>Show low-value assets</Trans>}
                    <ChevronDownIcon width={14} height={14} className={cn({ 'rotate-180': showLowValue })} />
                </button>
            ) : null}
        </div>
    );
});
