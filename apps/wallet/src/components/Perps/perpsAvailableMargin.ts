type PerpsAvailableToTrade = readonly [long: string, short: string];

/** What the selected side can spend: closing an open position first leaves the opposite side more. */
export function getPerpsDirectionalAvailableMargin(
    availableToTrade: PerpsAvailableToTrade | undefined,
    direction: 'buy' | 'sell',
) {
    return availableToTrade?.[direction === 'buy' ? 0 : 1];
}
