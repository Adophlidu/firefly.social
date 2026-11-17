export type SwapActivityStatus = 'success' | 'fail' | 'pending';

export interface SwapActivityStatusInput {
    owner?: string | null;
    tx_status?: string | null;
    txStatus?: string | null;
    is_intent?: boolean | null;
    isIntent?: boolean | null;
    intent_status?: number | null;
    intentStatus?: number | null;
    from_token?: unknown;
    fromToken?: unknown;
    to_token?: unknown;
    toToken?: unknown;
}

export function isSwapIntentActivity(
    activity: SwapActivityStatusInput | null | undefined,
    knownIntentActivity = false,
): boolean {
    const intentStatus = activity?.intent_status ?? activity?.intentStatus;
    return (
        knownIntentActivity ||
        activity?.is_intent === true ||
        activity?.isIntent === true ||
        typeof intentStatus === 'number'
    );
}

export function resolveSwapActivityStatus(activity: SwapActivityStatusInput): SwapActivityStatus {
    const intentStatus = activity.intent_status ?? activity.intentStatus;
    if (typeof intentStatus === 'number') {
        if ([-7, -6, -2, -1].includes(intentStatus)) return 'fail';
        if (intentStatus === 1) return 'success';
        return 'pending';
    }

    const status = (activity.tx_status ?? activity.txStatus ?? '').toLowerCase();
    if (status === 'success' || status === 'pending') return status;
    return 'fail';
}

export const SWAP_DETAIL_POLL_INTERVAL = 2000;

/**
 * The wallet lands on the detail page right after a swap, so the tab can sit there for hours.
 * Give the backend a bounded window to finish indexing, then stop hitting the API. Measured as
 * wall-clock since the page mounted rather than as a fetch count, so revisiting a cached query
 * starts a fresh window instead of inheriting a spent one.
 */
const SWAP_DETAIL_POLL_TIMEOUT = 120_000;

interface SwapDetailPollingOptions {
    activity: SwapActivityStatusInput | null | undefined;
    polling: boolean;
    isIntent: boolean;
    /** Milliseconds since the page started waiting; polling stops once the window is spent. */
    elapsedMs?: number;
}

function isPollWindowSpent(elapsedMs = 0) {
    return elapsedMs >= SWAP_DETAIL_POLL_TIMEOUT;
}

/**
 * Hold the loading state while a transaction the page expects to appear has not arrived. Once the
 * poll window is spent the page must fall through to its not-found handling rather than spin
 * forever on a request that is no longer being retried.
 */
export function shouldKeepSwapDetailPending({
    activity,
    polling,
    isIntent,
    elapsedMs,
}: SwapDetailPollingOptions): boolean {
    if (isPollWindowSpent(elapsedMs)) return false;
    return !activity && (polling || isIntent);
}

/**
 * A swap stops changing once it failed, or once it succeeded with the fields the detail page
 * renders: the owner and both token legs, which the backend attaches only after it finishes
 * indexing. An intent order settles on its status alone, since it carries no on-chain legs.
 */
function isSwapDetailSettled(activity: SwapActivityStatusInput, isIntentActivity: boolean): boolean {
    const status = resolveSwapActivityStatus(activity);
    if (status === 'pending') return false;
    if (isIntentActivity || status === 'fail') return true;
    return (
        !!activity.owner && !!(activity.from_token ?? activity.fromToken) && !!(activity.to_token ?? activity.toToken)
    );
}

export function resolveSwapDetailRefetchInterval({
    activity,
    polling,
    isIntent,
    elapsedMs,
}: SwapDetailPollingOptions): typeof SWAP_DETAIL_POLL_INTERVAL | false {
    if (isPollWindowSpent(elapsedMs)) return false;

    const shouldPollIntent = isSwapIntentActivity(activity, isIntent);

    // Nothing resolved yet: only the flows that expect the transaction to show up keep waiting.
    if (!activity) return polling || shouldPollIntent ? SWAP_DETAIL_POLL_INTERVAL : false;

    // Anything still being indexed keeps polling, including a link opened outside the post-swap
    // flow — that page would otherwise render a blank owner and a missing token card until reload.
    return isSwapDetailSettled(activity, shouldPollIntent) ? false : SWAP_DETAIL_POLL_INTERVAL;
}

/**
 * True when the poll window has closed without the detail ever becoming renderable: the query
 * still holds the realtime placeholder the backend returns for a transaction its indexer does
 * not know (a pending entry with no owner and no token legs, timestamped "now"). Rendering that
 * placeholder would present made-up data — "Swapped on Firefly, Block 0" — as if it were the
 * transaction, so the page should say it could not get the information instead.
 */
export function hasSwapDetailTimedOut({ activity, isIntent, elapsedMs }: SwapDetailPollingOptions): boolean {
    if (!isPollWindowSpent(elapsedMs)) return false;
    if (!activity) return false;
    return !isSwapDetailSettled(activity, isSwapIntentActivity(activity, isIntent));
}
