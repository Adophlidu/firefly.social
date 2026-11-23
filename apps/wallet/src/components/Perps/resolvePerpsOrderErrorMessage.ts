import { parseMinOrderValueError } from '@dimensiondev/perps-core';
import { t } from '@lingui/core/macro';

/** Hyperliquid's answer to any exchange action from an address that has never been funded. */
export function isPerpsAccountMissingError(message?: string) {
    return !!message && /^User or API Wallet \S+ does not exist/u.test(message);
}

export function resolvePerpsOrderErrorMessage(message: string) {
    const minimumOrderValue = parseMinOrderValueError(message);
    if (minimumOrderValue) return t`Minimum order value is ${minimumOrderValue} USDC.`;

    const normalizedMessage = message.replace(/^Order \d+:\s*/u, '');
    if (normalizedMessage.startsWith('Reduce only order would increase position')) {
        return t`Reduce Only order is too large.`;
    }

    switch (normalizedMessage) {
        case 'Service fee approval failed.':
            return t`Unable to approve the service fee. Please try again.`;
        case 'Wallet is unavailable.':
            return t`Wallet is unavailable.`;
        case 'Wallet or market is unavailable.':
            return t`Wallet or market is unavailable.`;
        case 'Market metadata is unavailable.':
            return t`Market metadata is unavailable.`;
        case 'Market price is unavailable.':
            return t`Market price is unavailable.`;
        case 'Mark price is unavailable.':
            return t`Mark price is unavailable.`;
        case 'Perpetuals are unavailable in this region.':
            return t`Perpetuals are unavailable in this region.`;
        case 'The order is no longer available.':
            return t`The order is no longer available.`;
        case 'The position is no longer available.':
            return t`The position is no longer available.`;
        case 'There are no open orders.':
            return t`There are no open orders.`;
        case 'There are no positions to close.':
            return t`There are no positions to close.`;
        case 'This order cannot be modified.':
            return t`This order cannot be modified.`;
        case 'Close-position TP/SL size cannot be modified.':
            return t`Close-position TP/SL size cannot be modified.`;
        case 'Market order prices cannot be modified.':
            return t`Market order prices cannot be modified.`;
        case 'Enter an order size.':
            return t`Enter an order size.`;
        case 'Enter a valid order size.':
            return t`Enter a valid order size.`;
        case 'Enter a limit price.':
            return t`Enter a limit price.`;
        case 'Enter a valid limit price.':
            return t`Enter a valid limit price.`;
        case 'Enter a valid order price.':
            return t`Enter a valid order price.`;
        case 'Enter a valid close size.':
            return t`Enter a valid close size.`;
        case 'Enter a take-profit or stop-loss price.':
            return t`Enter a take-profit or stop-loss price.`;
        case 'Enter a valid take-profit or stop-loss price.':
        case 'Invalid take-profit or stop-loss price.':
            return t`Enter a valid take-profit or stop-loss price.`;
        case 'Enter a valid TP/SL price.':
            return t`Enter a valid TP/SL price.`;
        case 'Insufficient margin.':
            return t`Insufficient margin.`;
        case 'Reduce Only order is too large.':
            return t`Reduce Only order is too large.`;
        case 'Margin can only be added to isolated positions.':
            return t`Margin can only be added to isolated positions.`;
        case 'The minimum margin amount is 0.01 USDC.':
            return t`The minimum margin amount is 0.01 USDC.`;
        case 'The amount exceeds the available margin.':
            return t`The amount exceeds the available margin.`;
        case 'Margin cannot be removed from this market.':
            return t`Margin cannot be removed from this market.`;
        case 'Enter a valid margin amount with no more than 2 decimal places.':
            return t`Enter a valid margin amount with no more than 2 decimal places.`;
        case 'The margin amount is outside the supported range.':
            return t`The margin amount is outside the supported range.`;
        default:
            return normalizedMessage;
    }
}
