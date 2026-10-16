import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useState } from 'react';

import { StockTokenItem, type StockTokenItemData } from '#/components/SwapUI/TokenSelector/StockTokenItem.js';
import {
    DEFAULT_VISIBLE_STOCK_TOKEN_COUNT,
    getVisibleStockTokens,
    hasMoreStockTokens,
} from '#/components/SwapUI/TokenSelector/stockTokenPresentation.js';

const EMPTY_STOCK_TOKENS: readonly StockTokenItemData[] = [];

interface StockTokenSectionProps {
    title: ReactNode;
    tokens: readonly StockTokenItemData[];
    onSelect: (token: StockTokenItemData) => void;
    selectedTokenId?: string;
    collapsible?: boolean;
    expanded?: boolean;
    onExpandedChange?: (expanded: boolean) => void;
    visibleCount: number;
}

function StockTokenSection({
    title,
    tokens,
    onSelect,
    selectedTokenId,
    collapsible = false,
    expanded = false,
    onExpandedChange,
    visibleCount,
}: StockTokenSectionProps) {
    const visibleTokens = collapsible ? getVisibleStockTokens(tokens, expanded, visibleCount) : tokens;
    const showToggle = collapsible && hasMoreStockTokens(tokens, visibleCount);

    return (
        <section className="flex flex-col">
            <h2 className="flex h-9 items-center px-4 text-sm font-medium leading-5 text-ui-v2-text-subdued">
                {title}
            </h2>
            {visibleTokens.map((token) => (
                <StockTokenItem
                    key={token.id}
                    token={token}
                    selected={selectedTokenId === token.id}
                    onSelect={onSelect}
                />
            ))}
            {showToggle ? (
                <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => onExpandedChange?.(!expanded)}
                    className="mx-4 mt-2 flex h-9 items-center gap-1.5 self-start rounded-full bg-ui-v2-surface-elevated px-3 text-[15px] font-medium leading-[22px] text-ui-v2-text-secondary outline-none hover:bg-ui-v2-surface-base focus-visible:ring-2 focus-visible:ring-ui-v2-text-primary"
                >
                    {expanded ? <Trans>Show less</Trans> : <Trans>Show all</Trans>}
                    <ChevronDownIcon
                        width={14}
                        height={14}
                        aria-hidden
                        className={classNames('transition-transform', expanded ? 'rotate-180' : undefined)}
                    />
                </button>
            ) : null}
        </section>
    );
}

export interface StockTokenSectionsProps {
    sameStockSymbol?: string;
    sameStockTokens?: readonly StockTokenItemData[];
    yourTokens?: readonly StockTokenItemData[];
    trendingTokens?: readonly StockTokenItemData[];
    onSelect: (token: StockTokenItemData) => void;
    selectedTokenId?: string;
    visibleCount?: number;
    className?: string;
}

export const StockTokenSections = memo(function StockTokenSections({
    sameStockSymbol,
    sameStockTokens = EMPTY_STOCK_TOKENS,
    yourTokens = EMPTY_STOCK_TOKENS,
    trendingTokens = EMPTY_STOCK_TOKENS,
    onSelect,
    selectedTokenId,
    visibleCount = DEFAULT_VISIBLE_STOCK_TOKEN_COUNT,
    className,
}: StockTokenSectionsProps) {
    const [sameStockExpanded, setSameStockExpanded] = useState(false);
    const [yourTokensExpanded, setYourTokensExpanded] = useState(false);
    const sameStockTitle = sameStockSymbol ? t`${sameStockSymbol} tokens` : t`Same-stock tokens`;

    return (
        <div className={classNames('flex flex-col gap-2 pb-4', className)}>
            {sameStockTokens.length ? (
                <StockTokenSection
                    title={sameStockTitle}
                    tokens={sameStockTokens}
                    onSelect={onSelect}
                    selectedTokenId={selectedTokenId}
                    collapsible
                    expanded={sameStockExpanded}
                    onExpandedChange={setSameStockExpanded}
                    visibleCount={visibleCount}
                />
            ) : null}
            {yourTokens.length ? (
                <StockTokenSection
                    title={<Trans>Your tokens</Trans>}
                    tokens={yourTokens}
                    onSelect={onSelect}
                    selectedTokenId={selectedTokenId}
                    collapsible
                    expanded={yourTokensExpanded}
                    onExpandedChange={setYourTokensExpanded}
                    visibleCount={visibleCount}
                />
            ) : null}
            {trendingTokens.length ? (
                <StockTokenSection
                    title={<Trans>Trendings</Trans>}
                    tokens={trendingTokens}
                    onSelect={onSelect}
                    selectedTokenId={selectedTokenId}
                    visibleCount={visibleCount}
                />
            ) : null}
        </div>
    );
});
