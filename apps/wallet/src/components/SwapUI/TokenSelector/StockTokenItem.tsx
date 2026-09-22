import type { NetworkType } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils/classNames';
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
            className={classNames(
                'flex h-16 w-full items-center gap-2.5 px-4 text-left outline-none transition-colors hover:bg-ui-v2-surface-elevated focus-visible:bg-ui-v2-surface-elevated focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ui-v2-text-primary disabled:cursor-not-allowed disabled:opacity-40',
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
                badgeSize={14}
                roundedSquareBadge
                className="shrink-0 [&>span:first-child]:bg-ui-v2-surface-neutral [&>span:first-child]:text-ui-v2-text-inverse"
                badgeClassName="ui-v2-token-badge !border-ui-v2-border-inverse"
            />

            <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex min-w-0 items-center gap-1">
                    <span className="truncate text-[15px] font-semibold leading-[22px] text-ui-v2-text-primary">
                        {token.symbol}
                    </span>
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
                        <span className="max-w-20 truncate rounded bg-ui-v2-surface-elevated px-1 py-0.5 text-[10px] font-medium leading-3 text-ui-v2-text-secondary">
                            {token.issuer}
                        </span>
                    ) : null}
                </span>
                <span className="flex min-w-0 items-center text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                    {hasName ? (
                        <span className="truncate">
                            {token.name}
                            {formattedAddress === '--' ? null : <span aria-hidden>｜</span>}
                        </span>
                    ) : null}
                    {formattedAddress === '--' ? null : <span className="shrink-0 font-mono">{formattedAddress}</span>}
                </span>
            </span>

            {token.isOwned ? (
                <span className="flex shrink-0 flex-col items-end font-mono">
                    <span className="text-right text-[15px] font-medium leading-[22px] text-ui-v2-text-primary">
                        {formattedBalance}
                    </span>
                    <span className="text-right text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                        {formattedUsdValue}
                    </span>
                </span>
            ) : (
                <span className="flex shrink-0 flex-col items-end font-mono">
                    <span className="text-right text-[15px] font-medium leading-[22px] text-ui-v2-text-primary">
                        {formattedMarketCap}
                    </span>
                    <span
                        className={classNames('text-right text-xs font-medium leading-4', {
                            'text-ui-v2-text-success': priceChangeState === 'positive',
                            'text-ui-v2-text-danger': priceChangeState === 'negative',
                            'text-ui-v2-text-tertiary': priceChangeState === 'unavailable',
                        })}
                    >
                        {formattedPriceChange}
                    </span>
                </span>
            )}
        </button>
    );
});
