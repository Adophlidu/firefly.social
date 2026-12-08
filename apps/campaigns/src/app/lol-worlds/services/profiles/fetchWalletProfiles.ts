/**
 * Public wallet-profile enrichment for leaderboard rows — the same endpoint
 * the web prediction pages use (POST /v2/wallet/profileinfo/list,
 * unauthenticated). The leaderboard only exposes Polymarket trading
 * addresses; this resolves them to the owner's social identity.
 */
import { reportSwallowedError } from '@dimensiondev/campaign/observability/reportError';

import { requestFireflyApi } from '#/app/lol-worlds/campaign.js';

export interface WalletProfile {
    displayName: string | null;
    handle: string | null;
    avatar: string | null;
}

interface RawAccount {
    displayName?: string;
    avatar?: string;
}

interface RawFarcasterProfile {
    username?: string;
    display_name?: string;
    avatar?: { url?: string } | null;
}

interface RawTwitterProfile {
    handle?: string;
}

interface RawWalletProfile {
    address?: string;
    ens?: string[];
    avatar?: string;
    primary_ens?: string | null;
}

interface RawWalletProfileInfo {
    account?: RawAccount | null;
    farcasterProfiles?: RawFarcasterProfile[] | null;
    twitterProfiles?: RawTwitterProfile[] | null;
    walletProfiles?: RawWalletProfile[] | null;
}

interface ProfilesResponse {
    walletAddress?: Array<Record<string, RawWalletProfileInfo>> | null;
}

/**
 * Priority mirrors the web's extractFallbackInfo for the sources that can own
 * a Polymarket proxy wallet: account → farcaster → twitter → wallet/ENS.
 */
function pickProfile(info: RawWalletProfileInfo): WalletProfile | null {
    const account = info.account;
    if (account?.displayName) {
        return { displayName: account.displayName, handle: null, avatar: account.avatar || null };
    }

    const farcaster = info.farcasterProfiles?.[0];
    if (farcaster && (farcaster.display_name || farcaster.username)) {
        return {
            displayName: farcaster.display_name || farcaster.username || null,
            handle: farcaster.username ?? null,
            avatar: farcaster.avatar?.url || null,
        };
    }

    const twitter = info.twitterProfiles?.[0];
    if (twitter?.handle) {
        // Twitter avatars need the web app's own stamp route — not reachable
        // from this microsite, so rows fall back to the letter tile.
        return { displayName: twitter.handle, handle: twitter.handle, avatar: null };
    }

    const wallet = info.walletProfiles?.[0];
    const ens = wallet?.primary_ens || wallet?.ens?.[0];
    if (ens) {
        return { displayName: ens, handle: null, avatar: wallet?.avatar || null };
    }

    return null;
}

/**
 * Resolves profiles for many addresses in one request. Never throws — rows
 * keep their address identity when the lookup fails or returns nothing.
 * The map is keyed by lowercase address (the response echoes the queried
 * addresses as its record keys).
 */
export async function fetchWalletProfiles(
    addresses: string[],
    signal?: AbortSignal,
): Promise<Map<string, WalletProfile>> {
    const map = new Map<string, WalletProfile>();
    const unique = [...new Set(addresses.map((address) => address.trim()).filter(Boolean))];
    if (!unique.length) return map;

    try {
        const data = await requestFireflyApi<ProfilesResponse>('/v2/wallet/profileinfo/list', {
            method: 'POST',
            auth: false,
            body: {
                walletAddress: unique,
                // Leaderboard addresses are Polymarket proxy/trading addresses.
                is_polymarketProxy: true,
                // Note: API has a typo - "betsPlatorm" instead of "betsPlatform"
                // (the web client sends the same typo).
                betsPlatorm: 'polymarket',
            },
            signal,
        });

        const wanted = new Set(unique.map((address) => address.toLowerCase()));
        for (const record of data?.walletAddress ?? []) {
            for (const [address, info] of Object.entries(record ?? {})) {
                // Only accept identities for the addresses we asked about.
                if (!wanted.has(address.toLowerCase())) continue;
                const profile = info ? pickProfile(info) : null;
                if (profile) map.set(address.toLowerCase(), profile);
            }
        }
    } catch (error) {
        // Best-effort enrichment — the leaderboard renders fine without it.
        reportSwallowedError(error, 'fetchWalletProfiles');
    }

    return map;
}
