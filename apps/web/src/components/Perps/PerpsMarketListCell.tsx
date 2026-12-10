'use client';

import { formatPerpsPercent, formatPerpsPrice } from '@dimensiondev/perps-core/utils';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { PerpsPinButton } from '@dimensiondev/ui/PerpsPinButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { type KeyboardEvent, memo, useCallback } from 'react';

import { toPerpsCoinDisplayName } from '#/components/Perps/marketSelection.js';
import { formatPerpsMarketUsd } from '#/components/Perps/perpsNumberPresentation.js';

export interface PerpsMarketCellItem {
    coin: string;
    maxLeverage?: number;
    szDecimals?: number;
    lastPrice?: string;
    priceChangeRatio?: number;
    volume?: string;
    /** Delisted on Hyperliquid; `filterAndOrderPerpsMarkets` leaves it out unless it is a favorite. */
    isDelisted?: boolean;
}

interface Props extends PerpsMarketCellItem {
    favorite?: boolean;
    selected: boolean;
    highlighted?: boolean;
    favoriteDisabled?: boolean;
    onSelect: (coin: string) => void;
    onToggleFavorite?: (coin: string) => void;
}

export const PERPS_MARKET_CELL_HEIGHT = 44;

export const PerpsMarketListCell = memo(function PerpsMarketListCell({
    coin,
    szDecimals,
    lastPrice,
    priceChangeRatio,
    volume,
    favorite = false,
    selected,
    highlighted = false,
    favoriteDisabled,
    onSelect,
    onToggleFavorite,
}: Props) {
    const coinDisplayName = toPerpsCoinDisplayName(coin);
    const volumeText = formatPerpsMarketUsd(volume);
    const priceText = szDecimals === undefined ? '--' : formatPerpsPrice(lastPrice, szDecimals);
    const changeText = priceChangeRatio === undefined ? '--' : formatPerpsPercent(priceChangeRatio, { signed: true });

    const handleKeyDown = useCallback(
        (event: KeyboardEvent<HTMLDivElement>) => {
            if (event.target !== event.currentTarget) return;
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            onSelect(coin);
        },
        [coin, onSelect],
    );

    return (
        <div
            role="option"
            tabIndex={0}
            aria-selected={selected}
            className={cn(
                'relative flex h-11 cursor-pointer items-center justify-between gap-2 px-3 text-left outline-none transition-colors hover:bg-lightBg focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-highlight',
                { 'bg-lightBg': selected || highlighted },
            )}
            onClick={() => onSelect(coin)}
            onKeyDown={handleKeyDown}
        >
            {selected ? <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-highlight" /> : null}
            <div className="flex min-w-0 flex-1 items-center gap-2">
                {onToggleFavorite ? (
                    <PerpsPinButton
                        variant="star"
                        pinned={favorite}
                        label={
                            favorite
                                ? t`Remove ${coinDisplayName} from favorites`
                                : t`Add ${coinDisplayName} to favorites`
                        }
                        className="size-4"
                        disabled={favoriteDisabled}
                        onClick={(event) => {
                            event.stopPropagation();
                            onToggleFavorite(coin);
                        }}
                    />
                ) : null}
                <PerpsCoinIcon aria-hidden coin={coin} name={coinDisplayName} size={24} />
                <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[13px] font-semibold leading-[18px] text-main">
                        {coinDisplayName}
                    </span>
                    <span className="truncate text-xs tabular-nums leading-4 text-second" title={volumeText.exact}>
                        {volumeText.display}
                    </span>
                </div>
            </div>
            <div className="flex shrink-0 flex-col items-end text-right tabular-nums">
                <span className="text-[13px] font-semibold leading-[18px] text-main">{priceText}</span>
                <span
                    className={cn(
                        'text-xs font-medium leading-4',
                        priceChangeRatio === undefined
                            ? 'text-second'
                            : priceChangeRatio >= 0
                              ? 'text-success'
                              : 'text-fail',
                    )}
                >
                    {changeText}
                </span>
            </div>
        </div>
    );
});
