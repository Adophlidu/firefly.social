import BigNumber from 'bignumber.js';

type PerpsAvailableToTrade = readonly [long: string, short: string];

export function getPerpsDirectionalAvailableMargin(
    availableToTrade: PerpsAvailableToTrade | undefined,
    direction: 'buy' | 'sell',
) {
    return availableToTrade?.[direction === 'buy' ? 0 : 1];
}

export function getPerpsAvailableMarginDisplayValue(availableToTrade: PerpsAvailableToTrade | undefined) {
    if (!availableToTrade) return undefined;
    return BigNumber.minimum(availableToTrade[0], availableToTrade[1]).toFixed();
}
