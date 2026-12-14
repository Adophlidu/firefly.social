import { formatPortfolioUSDCompact } from '#/helpers/formatPortfolioUSD.js';

/**
 * What a sub-account chip shows: `undefined` (skeleton) while loading, `null` (plus affordance)
 * when the account is not activated or holds nothing, otherwise the compact USD value.
 */
export function resolveSubAccountChipValue(
    isLoading: boolean,
    activated: boolean,
    value: string,
): string | null | undefined {
    if (isLoading) return undefined;
    return activated ? formatPortfolioUSDCompact(value) : null;
}
