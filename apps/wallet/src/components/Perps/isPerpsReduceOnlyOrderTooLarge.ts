import BigNumber from 'bignumber.js';

interface Options {
    isBuy: boolean;
    orderSize: string;
    positionSize?: string;
}

export function isPerpsReduceOnlyOrderTooLarge({ isBuy, orderSize, positionSize = '0' }: Options) {
    const signedPositionSize = new BigNumber(positionSize);
    const maxReducibleSize = BigNumber.max(isBuy ? signedPositionSize.negated() : signedPositionSize, 0);
    return maxReducibleSize.isZero() || new BigNumber(orderSize).gt(maxReducibleSize);
}
