'use client';

import { AlignMiddleIcon } from '@dimensiondev/icons/AlignMiddleIcon';
import { RefreshIcon } from '@dimensiondev/icons/RefreshIcon';
import { ShuffleIcon } from '@dimensiondev/icons/ShuffleIcon';
import { TransferIcon } from '@dimensiondev/icons/TransferIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback } from 'react';

import { SPREAD_SETTING_OPTIONS } from '#/constants/bets.js';
import { abbreviateOutcomeLabel } from '#/helpers/prediction/sportScoreUtils.js';
import type { BetsMarketDataForUI, MarketOrderBookSpread } from '#/types/prediction.js';

interface OrderBookHeaderProps {
    outcomeId: string;
    loading: boolean;
    market: BetsMarketDataForUI;
    showSpreadSetting: boolean;
    spread: MarketOrderBookSpread;
    onSpreadChange: (spread: MarketOrderBookSpread) => void;
    onRefresh: () => void;
    onScrollToCenter: () => void;
    onOutcomeChange: (outcomeId: string) => void;
}

export const OrderBookHeader = memo<OrderBookHeaderProps>(function OrderBookHeader({
    market,
    outcomeId,
    loading,
    showSpreadSetting,
    spread,
    onSpreadChange,
    onRefresh,
    onScrollToCenter,
    onOutcomeChange,
}) {
    const rawLabel = market.outcomes.find((x) => x.id === outcomeId)?.label;
    const outcomeLabel = rawLabel ? abbreviateOutcomeLabel(rawLabel) : undefined;

    const onToggleOutcome = useCallback(() => {
        const currentIndex = market.outcomes.findIndex((x) => x.id === outcomeId);
        const nextIndex = (currentIndex + 1) % market.outcomes.length;
        const nextOutcomeId = market.outcomes[nextIndex].id;
        onOutcomeChange(nextOutcomeId);
    }, [market.outcomes, outcomeId, onOutcomeChange]);
    const onToggleSpread = useCallback(() => {
        const currentIndex = SPREAD_SETTING_OPTIONS.findIndex((x) => x === spread);
        const nextIndex = (currentIndex + 1) % SPREAD_SETTING_OPTIONS.length;
        const nextSpread = SPREAD_SETTING_OPTIONS[nextIndex];
        onSpreadChange(nextSpread);
    }, [spread, onSpreadChange]);

    return (
        <div className="mb-3 flex min-w-0 items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center text-second">
                <span className="mr-1 min-w-0 truncate text-sm font-semibold text-main">
                    <Trans>Trade {outcomeLabel || '-'}</Trans>
                </span>
                <IconButton
                    icon={ShuffleIcon}
                    label={t`Toggle trade view`}
                    size="sm"
                    disabled={loading}
                    onClick={onToggleOutcome}
                />
                <IconButton
                    icon={AlignMiddleIcon}
                    label={t`Scroll to center`}
                    size="sm"
                    disabled={loading}
                    onClick={onScrollToCenter}
                />
            </div>
            <div className="flex shrink-0 items-center justify-between gap-1">
                <IconButton
                    icon={RefreshIcon}
                    label={t`Refresh`}
                    size="sm"
                    disabled={loading}
                    iconProps={{ className: cn('text-second', loading ? 'animate-spin' : '') }}
                    onClick={onRefresh}
                />
                {showSpreadSetting ? (
                    <ClickableButton
                        className="flex h-[22px] items-center gap-1 rounded-full bg-lightBg px-2"
                        disabled={loading}
                        onClick={onToggleSpread}
                    >
                        <span className="text-xs font-medium text-second">
                            <Trans>Spread {spread}¢</Trans>
                        </span>
                        <TransferIcon width={12} height={12} className="text-main" />
                    </ClickableButton>
                ) : null}
            </div>
        </div>
    );
});
