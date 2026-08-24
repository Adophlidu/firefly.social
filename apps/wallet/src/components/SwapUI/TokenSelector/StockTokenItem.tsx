import type { NetworkType } from '@dimensiondev/enums';
import { t } from '@lingui/core/macro';
import { memo, useCallback } from 'react';

import { Image } from '#/components/Image.js';
import {
    formatStockMarketCap,
    formatStockPriceChange,
    formatStockTokenAddress,
    formatStockTokenBalance,
    formatStockTokenUsdValue,
    getStockPriceChangeState,
    getStockTokenAccessibleName,
    type StockTokenNumericValue,
} from '#/components/SwapUI/TokenSelector/stockTokenPresentation.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import { cn } from '#/lib/utils.js';

export interface StockTokenItemData {
    id: string;
    networkType?: NetworkType;
    networkName?: string;
    chainId?: number;
    tokenLogoUrl?: string | null;
    chainLogoUrl?: string | null;
    issuer?: string | null;
    issuerLogoUrl?: string | null;
    symbol: string;
    name: string;
    address: string;
    isOwned: boolean;
    balance?: StockTokenNumericValue | null;
    usdValue?: StockTokenNumericValue | null;
    marketCapUsd?: StockTokenNumericValue | null;
    priceChange24h?: StockTokenNumericValue | null;
    disabled?: boolean;
}

export interface StockTokenItemProps {
    token: StockTokenItemData;
    onSelect: (token: StockTokenItemData) => void;
    selected?: boolean;
    className?: string;
}

export const StockTokenItem = memo(function StockTokenItem({
    token,
    onSelect,
    selected = false,
    className,
}: StockTokenItemProps) {
    const handleSelect = useCallback(() => onSelect(token), [onSelect, token]);
    const formattedAddress = formatStockTokenAddress(token.address);
    const priceChangeState = getStockPriceChangeState(token.priceChange24h);
    const hasName = token.name.trim().length > 0;
    const formattedBalance = formatStockTokenBalance(token.balance);
    const formattedUsdValue = formatStockTokenUsdValue(token.usdValue);
    const formattedMarketCap = formatStockMarketCap(token.marketCapUsd);
    const formattedPriceChange = formatStockPriceChange(token.priceChange24h);
    const financialSummary = token.isOwned
        ? t`Balance ${formattedBalance} ${token.symbol}; value ${formattedUsdValue}`
        : t`Market cap ${formattedMarketCap}; 24-hour change ${formattedPriceChange}`;

    return (
        <button
            type="button"
            disabled={token.disabled}
            aria-pressed={selected}
            aria-label={getStockTokenAccessibleName({ ...token, financialSummary })}
            onClick={handleSelect}
            className={cn(
                'flex h-16 w-full items-center gap-2.5 px-4 text-left outline-none transition-colors hover:bg-lightBg focus-visible:bg-lightBg focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-main disabled:cursor-not-allowed disabled:opacity-40',
                className,
            )}
        >
            <TokenIcon
                networkType={token.networkType}
                chainId={token.chainId}
                icon={token.tokenLogoUrl}
                badgeIcon={token.chainLogoUrl}
                name={token.name}
                symbol={token.symbol}
                size={40}
                badgeSize={16}
                roundedSquareBadge
                className="shrink-0"
                badgeClassName="border-primaryBottom"
            />

            <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex min-w-0 items-center gap-1">
                    <span className="truncate text-[15px] font-semibold leading-4 text-main">{token.symbol}</span>
                    {token.issuerLogoUrl ? (
                        <Image
                            unoptimized
                            src={token.issuerLogoUrl}
                            width={16}
                            height={16}
                            alt=""
                            className="size-4 shrink-0 object-contain"
                        />
                    ) : token.issuer ? (
                        <span className="max-w-20 truncate rounded bg-lightBg px-1 py-0.5 text-[10px] font-medium leading-3 text-second">
                            {token.issuer}
                        </span>
                    ) : null}
                </span>
                <span className="flex min-w-0 items-center gap-1 text-xs font-medium leading-3 text-main/60">
                    {hasName ? <span className="truncate">{token.name}</span> : null}
                    {formattedAddress === '--' ? null : (
                        <>
                            {hasName ? (
                                <span aria-hidden className="shrink-0">
                                    ｜
                                </span>
                            ) : null}
                            <span className="shrink-0">{formattedAddress}</span>
                        </>
                    )}
                </span>
            </span>

            {token.isOwned ? (
                <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-right text-sm font-semibold leading-[14px] text-main">
                        {formattedBalance}
                    </span>
                    <span className="text-right text-xs font-medium leading-3 text-main/60">{formattedUsdValue}</span>
                </span>
            ) : (
                <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-right text-sm font-semibold leading-[14px] text-main">
                        {formattedMarketCap}
                    </span>
                    <span
                        className={cn('text-right text-xs font-medium leading-3', {
                            'text-[#23751D] dark:text-[#6FD367]': priceChangeState === 'positive',
                            'text-[#D61F32] dark:text-[#FF6976]': priceChangeState === 'negative',
                            'text-main/60': priceChangeState === 'unavailable',
                        })}
                    >
                        {formattedPriceChange}
                    </span>
                </span>
            )}
        </button>
    );
});
