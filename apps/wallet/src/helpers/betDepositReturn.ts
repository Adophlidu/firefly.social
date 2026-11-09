/** A deposit that takes longer than this no longer returns to the order form. */
const BET_DEPOSIT_RETURN_TTL = 30 * 60 * 1000;

let pending: { path: string; savedAt: number } | null = null;

/**
 * Where a deposit started from the order form lands. Kept here rather than in the deposit URL
 * because picking a token replaces that URL; the wallet's router is in memory, so a reload clears
 * both.
 */
export function rememberBetDepositReturn(pathname: string, search: Record<string, string>, now = Date.now()) {
    pending = { path: `${pathname}?${new URLSearchParams(search).toString()}`, savedAt: now };
}

/** Undefined when the deposit did not start from the order form. */
export function getBetDepositReturnPath(now = Date.now()) {
    if (!pending || now - pending.savedAt > BET_DEPOSIT_RETURN_TTL) return undefined;
    return pending.path;
}

/** The form is back on screen, so a later deposit from elsewhere no longer belongs to it. */
export function clearBetDepositReturn() {
    pending = null;
}
