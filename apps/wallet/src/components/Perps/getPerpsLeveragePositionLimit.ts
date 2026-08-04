export interface PerpsMarginTier {
    lowerBound: string;
    maxLeverage: number;
}

export function getPerpsLeveragePositionLimit(
    marginTiers: PerpsMarginTier[] | undefined,
    leverage: number,
): string | undefined {
    return marginTiers?.find((tier) => tier.maxLeverage < leverage)?.lowerBound;
}
