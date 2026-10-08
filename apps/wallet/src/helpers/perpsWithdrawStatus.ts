import type { PerpsWithdrawStatus, PerpsWithdrawStatusValue } from '#/providers/types/Firefly.js';

/** How a withdraw status drives the UI/poller. */
export type PerpsWithdrawOutcome = 'pending' | 'success' | 'delayed' | 'failed';

/**
 * Relay withdraw statuses collapse into four outcomes: `delayed` resolves like
 * success (the funds are late, not lost — the caller toasts "arriving later"),
 * `failure`/`refund` are terminal errors, everything else keeps polling.
 */
export function resolvePerpsWithdrawOutcome(status: PerpsWithdrawStatusValue): PerpsWithdrawOutcome {
    switch (status) {
        case 'success':
        case 'delayed':
            return status;
        case 'failure':
        case 'refund':
            return 'failed';
        case 'waiting':
        case 'depositing':
        case 'pending':
        case 'submitted':
            return 'pending';
    }
}

/** Human-readable reason for a terminal failure, preferring the specific refund error. */
export function resolvePerpsWithdrawFailReason(status: PerpsWithdrawStatus): string {
    return status.refundFailReason || status.failReason || status.details || 'Withdrawal failed.';
}
