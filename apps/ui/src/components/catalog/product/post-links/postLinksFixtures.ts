/** Hand-built fixtures for the post-links catalog — kept out of the client demo
 *  module so the server catalog entry can read them too. */
import { ActionType } from '@dimensiondev/enums';
import type { FrameV1, FrameV2 } from '@dimensiondev/workers-frame';
import type { OpenGraph } from '@dimensiondev/workers-oembed';

/** Inline SVG placeholder so the catalog renders identically offline. */
export function placeholderImage(label: string, width: number, height: number, bg = '#6366f1', fg = '#ffffff') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
        <rect width="100%" height="100%" fill="${bg}"/>
        <text x="50%" y="50%" fill="${fg}" font-family="system-ui, sans-serif" font-size="${Math.round(
            Math.min(width, height) / 8,
        )}" font-weight="600" text-anchor="middle" dominant-baseline="middle">${label}</text>
    </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makeOpenGraph(overrides: Partial<OpenGraph> & Pick<OpenGraph, 'url'>): OpenGraph {
    return {
        type: 'website',
        favicon: '',
        title: null,
        description: null,
        site: null,
        image: null,
        isLarge: false,
        html: null,
        locale: null,
        ...overrides,
    };
}

export const OG_LARGE = makeOpenGraph({
    url: 'https://vitalik.eth.limo/general/2024/10/29/futures.html',
    title: 'The promise and challenges of crypto + AI applications',
    description:
        'There are a few major categories where crypto and AI intersect, each of which has different promise and different challenges.',
    site: 'vitalik.eth.limo',
    image: { url: placeholderImage('OG · 16:9', 1200, 675, '#0ea5e9'), width: 1200, height: 675 },
    isLarge: true,
});

export const OG_SMALL = makeOpenGraph({
    url: 'https://warpcast.com/dwr.eth/0x9f8a2c1b',
    title: 'Farcaster is now Snapchain — what changes for developers',
    description: 'A migration guide for hubs, apps, and frames.',
    site: 'Warpcast',
    image: { url: placeholderImage('OG', 400, 400, '#8b5cf6'), width: 400, height: 400 },
    isLarge: false,
});

/** A worker-declared large OG rendered minimized — the post surfaces its own
 *  media, so the hero shrinks to the horizontal 120px layout. */
export const OG_MINIMIZED = makeOpenGraph({
    url: 'https://firefly.social/blog/perps-500-pnl',
    title: 'Perps 500× PnL: how the leaderboard works',
    description:
        'Positions settle against the oracle price feed, not the chart. Here is how realized and unrealized PnL are computed, and when a position leaves the leaderboard.',
    site: 'firefly.social',
    image: { url: placeholderImage('OG · 1.91:1', 1200, 630, '#f59e0b'), width: 1200, height: 630 },
    isLarge: true,
});

export const OG_NO_IMAGE = makeOpenGraph({
    url: 'https://firefly.social/blog/what-are-post-links',
    title: 'What are post links?',
    description: 'How Firefly classifies every URL in a cast into a rich embed.',
    site: 'firefly.social',
});

export const MINI_APP: FrameV2 = {
    x_url: 'https://yoink.party/',
    x_version: 2,
    version: 'next',
    imageUrl: placeholderImage('Yoink! · 3:2', 900, 600, '#1d4ed8'),
    button: {
        title: 'Play Yoink!',
        action: {
            type: 'launch_frame',
            name: 'Yoink!',
            url: 'https://yoink.party/',
            splashImageUrl: placeholderImage('Y', 200, 200, '#1d4ed8'),
            splashBackgroundColor: '#1d4ed8',
        },
    },
};

/** Manifest-only mini app — no top-level imageUrl/button title, resolves through x_manifest. */
export const MINI_APP_MANIFEST: FrameV2 = {
    x_url: 'https://app.frames.win/',
    x_version: 2,
    version: 'next',
    imageUrl: '',
    button: {
        title: '',
        action: {
            type: 'launch_miniapp',
            name: 'Frames Win',
            url: 'https://app.frames.win/',
            splashImageUrl: '',
            splashBackgroundColor: '#059669',
        },
    },
    x_manifest: {
        frame: {
            version: '1',
            name: 'Frames Win',
            homeUrl: 'https://app.frames.win/',
            iconUrl: placeholderImage('FW', 200, 200, '#059669'),
            imageUrl: placeholderImage('Frames Win · 3:2', 900, 600, '#059669'),
            buttonTitle: 'Open Frames Win',
            splashBackgroundColor: '#059669',
        },
    },
};

export const FRAME_V1: FrameV1 = {
    x_version: 1,
    url: 'https://frames.neynar.com/f/poll/abc123',
    title: 'Which chain do you deploy to first?',
    version: 'vNext',
    image: { url: placeholderImage('Frame V1 · 1.91:1', 955, 500, '#db2777'), width: 955, height: 500 },
    postUrl: 'https://frames.neynar.com/f/poll/abc123',
    input: { label: 'Add a comment (optional)' },
    buttons: [
        { index: 1, text: 'Base', action: ActionType.Post },
        { index: 2, text: 'Optimism', action: ActionType.Post },
        { index: 3, text: 'Arbitrum', action: ActionType.Post },
        { index: 4, text: 'Results', action: ActionType.Link, target: 'https://frames.neynar.com/f/poll/abc123' },
    ],
    refreshPeriod: 0,
    aspectRatio: '1.91:1',
};
