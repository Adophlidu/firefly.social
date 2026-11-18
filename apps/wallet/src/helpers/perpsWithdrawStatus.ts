import type { PerpsWithdrawStatus } from '#/providers/types/Firefly.js';

/** How a withdraw status drives the UI/poller. */
export type PerpsWithdrawOutcome = 'pending' | 'success' | 'delayed' | 'failed';

/**
 * Withdraw statuses collapse into four outcomes. `delayed` resolves like success (the funds are
 * late, not lost; the caller toasts "arriving later"): the backend reports it as `pending` with
 * `relayStatus: 'delayed'`, older backends as `delayed`. `fail`, `failure` and `refund` are terminal
 * errors; everything else, unknown values included, keeps polling.
 */
export function resolvePerpsWithdrawOutcome({
    status,
    relayStatus,
}: Pick<PerpsWithdrawStatus, 'status' | 'relayStatus'>): PerpsWithdrawOutcome {
    switch (status) {
        case 'success':
            return 'success';
        case 'delayed':
            return 'delayed';
        case 'fail':
        case 'failure':
        case 'refund':
            return 'failed';
        default:
            return relayStatus === 'delayed' ? 'delayed' : 'pending';
    }
}

/** Human-readable reason for a terminal failure, preferring the specific refund error. */
export function resolvePerpsWithdrawFailReason(status: PerpsWithdrawStatus): string {
    return status.refundFailReason || status.failReason || status.details || 'Withdrawal failed.';
}
