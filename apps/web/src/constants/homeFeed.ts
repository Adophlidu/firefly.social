export const HOME_PUBLIC_FEED_TIMEOUT_MS = 3_000;
export const HOME_PERSONALIZED_FEED_TIMEOUT_MS = 8_000;

export class HomeFeedProviderTimeoutError extends Error {
    override name = 'HomeFeedProviderTimeoutError';
}
