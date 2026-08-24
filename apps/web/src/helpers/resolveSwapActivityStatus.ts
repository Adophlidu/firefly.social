export type SwapActivityStatus = 'success' | 'fail' | 'pending';

export interface SwapActivityStatusInput {
    owner?: string | null;
    tx_status?: string | null;
    txStatus?: string | null;
    is_intent?: boolean | null;
    isIntent?: boolean | null;
    intent_status?: number | null;
    intentStatus?: number | null;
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

interface SwapDetailPollingOptions {
    activity: SwapActivityStatusInput | null | undefined;
    polling: boolean;
    isIntent: boolean;
}

export function shouldKeepSwapDetailPending({ activity, polling, isIntent }: SwapDetailPollingOptions): boolean {
    return !activity && (polling || isIntent);
}

export function resolveSwapDetailRefetchInterval({
    activity,
    polling,
    isIntent,
}: SwapDetailPollingOptions): 2000 | false {
    const shouldPollIntent = isSwapIntentActivity(activity, isIntent);
    if (shouldPollIntent) return !activity || resolveSwapActivityStatus(activity) === 'pending' ? 2000 : false;
    if (polling && !activity) return 2000;
    if (!activity || activity.owner) return false;
    return 2000;
}
