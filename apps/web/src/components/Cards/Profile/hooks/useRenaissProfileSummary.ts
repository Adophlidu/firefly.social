import { formatUsd, USD_PLACEHOLDER } from '@dimensiondev/renaiss/formatUsdCents';

import { useRenaissPortfolioValue } from '#/hooks/cards/useRenaissPortfolioValue.js';

/**
 * Portfolio and card count of a Renaiss hosted EOA for the profile wallet card, formatted from
 * `useRenaissPortfolioValue`. The count gets a `+` while it is a lower bound.
 */
export function useRenaissProfileSummary(safe: string | null) {
    const { portfolio, isLoading, isCardsLoading, cardsCount, hasMore } = useRenaissPortfolioValue(safe);

    const portfolioText = isLoading || !portfolio ? USD_PLACEHOLDER : formatUsd(portfolio);
    const cardsCountText = isCardsLoading ? '--' : `${cardsCount.toLocaleString('en-US')}${hasMore ? '+' : ''}`;

    return { portfolioText, cardsCountText };
}
