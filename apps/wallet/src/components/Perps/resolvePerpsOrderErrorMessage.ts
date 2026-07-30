import { parseMinOrderValueError } from '@dimensiondev/perps-core';

export function resolvePerpsOrderErrorMessage(message: string) {
    const minimumOrderValue = parseMinOrderValueError(message);
    if (minimumOrderValue) return `Minimum order value is ${minimumOrderValue} USDC.`;
    return message.replace(/^Order \d+:\s*/u, '');
}
