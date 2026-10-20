import { Md5 } from '@dimensiondev/md5';

const ONE_HOUR_MS = 60 * 60 * 1000;

/**
 * Seed for the Trending Clubs picks: stable for one viewer within an hour, different across viewers.
 * The account id is hashed so it never shows up in the request URL.
 */
export function getSuggestedChannelsSeed(accountId: string | number | undefined, now = Date.now()) {
    const viewer = Md5.hashStr(accountId === undefined ? 'anonymous' : `${accountId}`).slice(0, 12);
    return `${viewer}:${Math.floor(now / ONE_HOUR_MS)}`;
}
