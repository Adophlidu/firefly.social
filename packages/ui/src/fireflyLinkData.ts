/** firefly.social link recognition and URL building. Identity only: display data is fetched by the client. */

export type FireflyLinkSocialSource = 'farcaster' | 'lens' | 'x' | 'bsky';
export type FireflyLinkClubSource = Exclude<FireflyLinkSocialSource, 'x'>;
export type FireflyLinkPredictionPlatform = 'polymarket' | 'opinion';
type FireflyLinkSearchType = 'users' | 'posts' | 'tokens' | 'prediction' | 'clubs';

export type FireflyLinkTarget =
    | { kind: 'post'; source: FireflyLinkSocialSource; id: string }
    | { kind: 'profile'; source: FireflyLinkSocialSource; handle: string }
    | { kind: 'wallet'; address: string; chain: 'evm' | 'solana' }
    | { kind: 'prediction'; platform: FireflyLinkPredictionPlatform; id: string; multi: boolean }
    | { kind: 'predictionTrader'; platform: FireflyLinkPredictionPlatform; address: string }
    | { kind: 'token'; market: 'cex'; coingeckoId: string }
    | { kind: 'token'; market: 'dex'; chainId: number; address: string }
    | { kind: 'perps'; coin: string }
    | { kind: 'tx'; chainId: number; hash: string }
    | { kind: 'club'; source: FireflyLinkClubSource; id: string }
    | { kind: 'article'; id: string }
    | { kind: 'search'; type: FireflyLinkSearchType; query: string; source?: FireflyLinkSocialSource }
    | { kind: 'predictionCategory'; slugs: string[] };

// Explicit allowlist: an open *.firefly.social wildcard would also match subdomains we don't control.
const HOSTS = new Set([
    'firefly.social',
    'canary.firefly.social',
    'staging.firefly.social',
    'alpha.firefly.social',
    'beta.firefly.social',
]);
const LOCALES = new Set(['en', 'es', 'ja', 'ko', 'zh-Hans', 'zh-Hant']);

// The app emits `x` for Twitter but still routes `twitter`.
const SOCIAL_SOURCES: Record<string, FireflyLinkSocialSource> = {
    farcaster: 'farcaster',
    lens: 'lens',
    x: 'x',
    twitter: 'x',
    bsky: 'bsky',
};
const CLUB_SOURCES = new Set<string>(['farcaster', 'lens', 'bsky']);
const SOURCELESS_SEARCH_TYPES = new Set<string>(['users', 'tokens', 'prediction']);

const EVM_ADDRESS = /^0x[a-fA-F0-9]{40}$/;
const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const POSITIVE_INT = /^[1-9][0-9]{0,19}$/;
const MAX_ID_LENGTH = 256;

function isId(value: string | undefined): value is string {
    return !!value && value.trim() !== '' && value.length <= MAX_ID_LENGTH;
}

function decodeSegments(pathname: string): string[] | null {
    const segments: string[] = [];
    for (const raw of pathname.split('/')) {
        if (raw === '') continue;
        try {
            segments.push(decodeURIComponent(raw));
        } catch {
            return null;
        }
    }
    return segments;
}

function walletTarget(address: string | undefined): FireflyLinkTarget | null {
    if (!address) return null;
    if (EVM_ADDRESS.test(address)) return { kind: 'wallet', address, chain: 'evm' };
    if (SOLANA_ADDRESS.test(address)) return { kind: 'wallet', address, chain: 'solana' };
    return null;
}

/**
 * Recognise a firefly.social page URL the chat can show as a chip. Only the
 * route shapes in #10905 match; anything else (other hosts, settings pages,
 * malformed ids) returns null and stays a plain link.
 */
export function parseFireflyLinkUrl(href: string): FireflyLinkTarget | null {
    let url: URL;
    try {
        url = new URL(href);
    } catch {
        return null;
    }
    if (url.protocol !== 'https:' || url.port || !HOSTS.has(url.hostname)) return null;

    const decoded = decodeSegments(url.pathname);
    if (!decoded) return null;
    const segments = decoded.length > 1 && LOCALES.has(decoded[0]!) ? decoded.slice(1) : decoded;
    const [first, second, third, fourth] = segments;
    const count = segments.length;

    switch (first) {
        case 'post': {
            const source = second ? SOCIAL_SOURCES[second] : undefined;
            if (count !== 3 || !source || !isId(third)) return null;
            return { kind: 'post', source, id: third };
        }
        case 'profile': {
            if (count !== 3 && count !== 4) return null;
            if (second === 'wallet' || second === 'wallets') return walletTarget(third);
            const source = second ? SOCIAL_SOURCES[second] : undefined;
            if (!source || !isId(third)) return null;
            return { kind: 'profile', source, handle: third.replace(/^@/, '') };
        }
        case 'polymarket':
        case 'opinion': {
            if (count !== 3 || !isId(third)) return null;
            if (second === 'event') {
                return {
                    kind: 'prediction',
                    platform: first,
                    id: third,
                    multi: url.searchParams.get('type') === 'multi',
                };
            }
            if (second === 'profile' && EVM_ADDRESS.test(third)) {
                return { kind: 'predictionTrader', platform: first, address: third };
            }
            return null;
        }
        case 'token': {
            if (second === 'cex' && count === 3 && third && SLUG.test(third)) {
                return { kind: 'token', market: 'cex', coingeckoId: third };
            }
            if (second === 'dex' && count === 4 && third && POSITIVE_INT.test(third) && fourth) {
                if (!EVM_ADDRESS.test(fourth) && !SOLANA_ADDRESS.test(fourth)) return null;
                return { kind: 'token', market: 'dex', chainId: Number(third), address: fourth };
            }
            return null;
        }
        case 'perpetuals':
            if (count !== 2 || !isId(second) || /-USDC$/i.test(second)) return null;
            return { kind: 'perps', coin: second };
        case 'tx':
            if (count !== 3 || !second || !POSITIVE_INT.test(second) || !isId(third)) return null;
            return { kind: 'tx', chainId: Number(second), hash: third };
        case 'club':
            if ((count !== 3 && count !== 4) || !second || !CLUB_SOURCES.has(second) || !isId(third)) return null;
            return { kind: 'club', source: second as FireflyLinkClubSource, id: third };
        case 'article':
            if (count !== 2 || !isId(second)) return null;
            return { kind: 'article', id: second };
        case 'search': {
            const query = url.searchParams.get('q') ?? undefined;
            if (!isId(query)) return null;
            if (count === 2 && second && SOURCELESS_SEARCH_TYPES.has(second)) {
                return { kind: 'search', type: second as FireflyLinkSearchType, query };
            }
            if (count === 3 && second === 'clubs') return { kind: 'search', type: 'clubs', query };
            const source = second ? SOCIAL_SOURCES[second] : undefined;
            if (count === 3 && source && third === 'posts') return { kind: 'search', type: 'posts', query, source };
            return null;
        }
        case 'predictions': {
            if (second !== 'category' || count < 3 || count > 5) return null;
            const slugs = segments.slice(2);
            if (!slugs.every((slug) => SLUG.test(slug))) return null;
            return { kind: 'predictionCategory', slugs };
        }
        default:
            return null;
    }
}

const CLUB_TYPES: Record<FireflyLinkClubSource, string> = {
    farcaster: 'farcaster-channel',
    lens: 'lens-group',
    bsky: 'bsky-feed',
};

/** Site-relative firefly.social path for a link target. Mirrors the apps/web route shapes. */
export function resolveFireflyLinkPath(target: FireflyLinkTarget): string {
    const e = encodeURIComponent;
    switch (target.kind) {
        case 'post':
            return `/post/${target.source}/${e(target.id)}`;
        case 'profile':
            return `/profile/${target.source}/${e(target.handle)}`;
        case 'wallet':
            return `/profile/wallet/${e(target.address)}`;
        case 'prediction':
            return `/${target.platform}/event/${e(target.id)}${target.multi ? '?type=multi' : ''}`;
        case 'predictionTrader':
            return `/${target.platform}/profile/${e(target.address)}`;
        case 'token':
            return target.market === 'cex'
                ? `/token/cex/${e(target.coingeckoId)}`
                : `/token/dex/${target.chainId}/${e(target.address)}`;
        case 'perps':
            return `/perpetuals/${e(target.coin)}`;
        case 'tx':
            return `/tx/${target.chainId}/${e(target.hash)}`;
        case 'club':
            return `/club/${target.source}/${e(target.id)}`;
        case 'article':
            return `/article/${e(target.id)}`;
        case 'search': {
            const q = `?q=${e(target.query)}`;
            if (target.type === 'clubs') return `/search/clubs/${CLUB_TYPES.farcaster}${q}`;
            if (target.type === 'posts') return `/search/${target.source ?? 'x'}/posts${q}`;
            return `/search/${target.type}${q}`;
        }
        case 'predictionCategory':
            return `/predictions/category/${target.slugs.join('/')}`;
    }
}

export function resolveFireflyLinkHref(target: FireflyLinkTarget, siteUrl: string): string {
    return `${siteUrl}${resolveFireflyLinkPath(target)}`;
}

/** Stable cache key: the canonical path is unique per entity. */
export function fireflyLinkKey(target: FireflyLinkTarget): string {
    return resolveFireflyLinkPath(target);
}

export function shortAddress(value: string): string {
    if (value.length <= 13) return value;
    return value.startsWith('0x')
        ? `${value.slice(0, 6)}…${value.slice(-4)}`
        : `${value.slice(0, 4)}…${value.slice(-4)}`;
}

function titleCase(slug: string): string {
    return slug
        .split('-')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

const PLATFORM_NAMES: Record<FireflyLinkSocialSource | FireflyLinkPredictionPlatform, string> = {
    farcaster: 'Farcaster',
    lens: 'Lens',
    x: 'X',
    bsky: 'Bluesky',
    polymarket: 'Polymarket',
    opinion: 'Opinion',
};

export function fireflyLinkPlatformName(platform: FireflyLinkSocialSource | FireflyLinkPredictionPlatform): string {
    return PLATFORM_NAMES[platform];
}

export interface FireflyLinkLabel {
    primary: string;
    secondary?: string;
}

/**
 * Label derived from identity alone: shown while pending and kept when hydration fails.
 * null means the identity has nothing readable (post, article); the component shows a translated generic.
 */
export function resolveFireflyLinkPendingLabel(target: FireflyLinkTarget): FireflyLinkLabel | null {
    switch (target.kind) {
        case 'post':
        case 'article':
            return null;
        case 'profile':
            return { primary: `@${target.handle}` };
        case 'wallet':
        case 'predictionTrader':
            return { primary: shortAddress(target.address) };
        case 'prediction':
            return { primary: target.id };
        case 'token':
            return { primary: target.market === 'cex' ? target.coingeckoId : shortAddress(target.address) };
        case 'perps':
            return { primary: target.coin };
        case 'tx':
            return { primary: shortAddress(target.hash) };
        case 'club':
            return { primary: target.source === 'farcaster' ? `/${target.id}` : shortAddress(target.id) };
        case 'search':
            return { primary: `"${target.query}"` };
        case 'predictionCategory':
            return { primary: titleCase(target.slugs.at(-1) ?? '') };
    }
}
