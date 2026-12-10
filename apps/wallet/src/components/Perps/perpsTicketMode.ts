export type PerpsTicketMode = 'simple' | 'advanced';

const PERPS_TICKET_MODE_STORAGE_KEY = 'firefly-perps-ticket-mode';

function isPerpsTicketMode(value: unknown): value is PerpsTicketMode {
    return value === 'simple' || value === 'advanced';
}

/** The mode the user last picked on the order form, or null when they never picked one. */
export function readStoredPerpsTicketMode(): PerpsTicketMode | null {
    if (typeof window === 'undefined') return null;

    try {
        const value = window.localStorage.getItem(PERPS_TICKET_MODE_STORAGE_KEY);
        return isPerpsTicketMode(value) ? value : null;
    } catch {
        return null;
    }
}

export function storePerpsTicketMode(mode: PerpsTicketMode) {
    try {
        window.localStorage.setItem(PERPS_TICKET_MODE_STORAGE_KEY, mode);
    } catch {
        // Storage can be unavailable (private mode, blocked iframe storage): the choice lasts for this form only.
    }
}

/**
 * Which ticket the form shows, or null while that cannot be decided yet.
 *
 * - An intent for a limit order (a price picked from the order book) always gets the full ticket:
 *   the Simple ticket places market orders only, and must never turn a limit order into one.
 * - Otherwise a stored choice wins.
 * - Without one, a user who already trades (an open position or a resting order) gets the full
 *   ticket and everyone else the Simple one. `isTrading` is undefined while the account loads: the
 *   form waits instead of guessing, so it does not flip from one ticket to the other. An account
 *   that failed to load gets the full ticket, which never changes leverage on its own.
 */
export function resolvePerpsTicketMode({
    stored,
    isTrading,
    accountFailed,
    wantsLimitOrder,
}: {
    stored: PerpsTicketMode | null;
    isTrading: boolean | undefined;
    accountFailed: boolean;
    wantsLimitOrder: boolean;
}): PerpsTicketMode | null {
    if (wantsLimitOrder) return 'advanced';
    if (stored) return stored;
    if (accountFailed) return 'advanced';
    if (isTrading === undefined) return null;
    return isTrading ? 'advanced' : 'simple';
}
