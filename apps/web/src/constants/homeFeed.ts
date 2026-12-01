export const HOME_PUBLIC_FEED_TIMEOUT_MS = 3_000;
export const HOME_PERSONALIZED_FEED_TIMEOUT_MS = 8_000;
// The trades feeds query at most two sources (swaps, perps) and have no other provider to
// unblock, while their endpoints can take 10-15 s; the home-feed deadline would cut them off.
export const TRADES_FEED_TIMEOUT_MS = 20_000;

export class HomeFeedProviderTimeoutError extends Error {
    override name = 'HomeFeedProviderTimeoutError';
}
