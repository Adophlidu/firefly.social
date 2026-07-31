import type { PerpsOrderOutcome } from '@dimensiondev/iframe-bridge';
import type { OrderSuccessResponse } from '@nktkas/hyperliquid/api/exchange';

export function resolvePerpsOrderOutcome(response: OrderSuccessResponse): PerpsOrderOutcome | undefined {
    const status = response.response.data.statuses[0];
    if (!status || typeof status !== 'object') return;
    if ('filled' in status) return 'filled';
    if ('resting' in status) return 'resting';
    return;
}
