import { BigNumber } from 'bignumber.js';

export function computePerpsDepositExecutionFee(inputUsd: string, estimatedReceivedUsd: string): string | null {
    const input = new BigNumber(inputUsd);
    const estimatedReceived = new BigNumber(estimatedReceivedUsd);

    if (!input.isFinite() || !estimatedReceived.isFinite() || input.lte(0) || estimatedReceived.lte(0)) {
        return null;
    }

    const displayedInput = input.decimalPlaces(2, BigNumber.ROUND_DOWN);
    const displayedEstimatedReceived = estimatedReceived.decimalPlaces(2, BigNumber.ROUND_DOWN);
    const fee = displayedInput.minus(displayedEstimatedReceived);
    return fee.gt(0) ? fee.toFixed() : null;
}
