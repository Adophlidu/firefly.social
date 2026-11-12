import { IS_DEVELOPMENT } from '@dimensiondev/constants';
import { type NextRequest, NextResponse } from 'next/server.js';

import { AGENT_INIT_SCRIPT_CSP_HASH } from '#/helpers/agentInitScript.js';
import { ASIDE_HIDDEN_HINT_INIT_SCRIPT_CSP_HASH } from '#/helpers/asideHiddenHint.js';
import { HOME_SESSION_HINT_INIT_SCRIPT_CSP_HASH } from '#/helpers/homeSessionHint.js';

const EXTRA_SOURCES = IS_DEVELOPMENT
    ? [
          'http://localhost:3000',
          'http://localhost:3001',
          'ws://localhost:3000',
          'ws://localhost:3001',
          '*.vercel-scripts.com',
          'vercel.live',
      ]
    : [];

// Violation reports go to our own beacon route (apps/web/src/app/api/beacon/csp/route.ts).
// `report-uri` is the legacy directive every browser honours; `report-to` + the
// Reporting-Endpoints header is the Reporting API replacement (Chromium).
const CSP_REPORT_PATH = '/api/beacon/csp';
const CSP_REPORT_GROUP = 'csp-endpoint';

// apps/ui assetPrefix (cross-origin /_next chunks when /ui is rewritten onto firefly.social)
const UI_CATALOG_ORIGINS = [
    'https://firefly-social-ui.firefly.social',
    'https://firefly-social-ui-staging.firefly.social',
    'https://firefly-social-ui-canary.firefly.social',
];

/**
 * Builds CSP policy.
 * This matches the CSP_SETTINGS from next.config.ts
 */
function buildCSP(): string {
    const defaultSrc = ["'self'", ...EXTRA_SOURCES];

    const connectSrc = [
        "'self'",
        // client-generated object URLs (e.g. the Polymarket share image) are fetched back by
        // download/copy helpers — same-origin local data, safe to allow
        'blob:',
        // First party
        '*.r2d2.to',
        'api.firefly.land',
        'api-dev.firefly.land',
        'mask-network.firefly.land',
        'mask-network-dev.firefly.land',
        'stamp.firefly.land',
        'stamp-dev.firefly.land',
        'firefly.land',
        '*.grove.storage',

        'stream.farcaster.xyz',
        '*.bsky.network',
        'bsky.social',
        'public.api.bsky.app',
        // GIF picker (composer). The listing API goes through our own worker, but
        // downloadMediaObjects() still fetches the picked GIF (or its still thumb)
        // straight from KLIPY's CDN before uploading it to each platform.
        'static.klipy.com',
        '*.farcaster.xyz',
        'api.warpcast.com',

        // CDN
        '*.cloudflarestream.com',

        // Twitter
        'video.twimg.com',

        // Lens
        'api.lens.xyz',

        // Orb Chat
        'https://ruiftgqhbghujyxlnjql.supabase.co',
        'wss://ruiftgqhbghujyxlnjql.supabase.co',

        'static.cloudflareinsights.com',
        '*.google-analytics.com',

        // Google One Tap (components/Login/GoogleOneTap.tsx)
        'https://accounts.google.com/gsi/',

        // Web3 APIs
        '*.quiknode.pro',
        'auth.privy.io',
        'api.web3modal.org',
        'cca-lite.coinbase.com',
        'eth.llamarpc.com',
        'polygon.drpc.org',
        '*.alchemy.com',

        // Hyperliquid
        'https://api.hyperliquid.xyz',
        'wss://api.hyperliquid.xyz',
        'https://api.hyperliquid-testnet.xyz',
        'wss://api.hyperliquid-testnet.xyz',

        // polymarket
        '*.polymarket.com',
        'wss://ws-subscriptions-clob.polymarket.com',
        // Live crypto price feed (PolyboltWebSocketProvider) — schemeless *.polymarket.com does not
        // cover wss here, so the live price chart WS must be allow-listed explicitly.
        'wss://ws-live-v2.polymarket.com',

        // SuperFortune share-card image download
        '*.superfortune.xyz',

        '*.walletconnect.com',
        '*.walletconnect.org',
        'wss://*.walletconnect.org',
        ...EXTRA_SOURCES,
    ];

    const scriptSrc = [
        "'self'",
        "'report-sample'",
        // Pre-paint theme script (WEB_THEME_INIT_SCRIPT in apps/web/src/app/layout.tsx)
        // enable hash-based script in development will require all scripts to be trusted, which will break dev mode of React and Next.js
        IS_DEVELOPMENT ? null : "'sha256-IoD/NIHBstSh6bn2b6skgzYWAE/UK41u8Khs6lUyB4w='",
        // Pre-paint ?agent=firefly_app sidebar anti-flash + GA agent seed (AGENT_INIT_SCRIPT)
        IS_DEVELOPMENT ? null : AGENT_INIT_SCRIPT_CSP_HASH,
        // Pre-paint session hint script (HOME_SESSION_HINT_INIT_SCRIPT in apps/web/src/app/layout.tsx);
        // the hash lives next to the script so a test can recompute it from the source string
        IS_DEVELOPMENT ? null : HOME_SESSION_HINT_INIT_SCRIPT_CSP_HASH,
        // Pre-paint aside-hidden sidebar fold script (ASIDE_HIDDEN_HINT_INIT_SCRIPT in
        // apps/web/src/app/layout.tsx); the hash lives next to the script so a test can
        // recompute it from the source string
        IS_DEVELOPMENT ? null : ASIDE_HIDDEN_HINT_INIT_SCRIPT_CSP_HASH,
        IS_DEVELOPMENT ? "'unsafe-eval' 'unsafe-inline'" : null,
        'www.googletagmanager.com',
        'static.cloudflareinsights.com',
        // Google One Tap
        'https://accounts.google.com/gsi/client',
        ...UI_CATALOG_ORIGINS,
        ...EXTRA_SOURCES,
    ].filter(Boolean) as string[];

    const mediaSrc = ['*', 'data:', 'blob:'];

    const styleSrc = [
        "'self'",
        "'unsafe-inline'",
        'fonts.reown.com',
        'fonts.googleapis.com',
        'media.firefly.land',
        // TODO: really? why we have CSS from these domains?
        'coin-images.coingecko.com',
        'imagedelivery.net',
        'warpcast.com',
        // Google One Tap
        'https://accounts.google.com/gsi/style',
        ...UI_CATALOG_ORIGINS,
        ...EXTRA_SOURCES,
    ];

    const fontSrc = [
        "'self'",
        'fonts.reown.com',
        'fonts.googleapis.com',
        'imagedelivery.net',
        'coin-images.coingecko.com',
        'media.firefly.land',
        'warpcast.com',
        ...UI_CATALOG_ORIGINS,
        ...EXTRA_SOURCES,
    ];

    // fallback to child-src, then default-src
    const workerSrc = ["'self'", 'blob:', ...EXTRA_SOURCES];

    // what iframe we can load, fallback to child-src, then default-src
    const frameSrc = [
        "'self'",
        'player.twitch.tv',
        'clips.twitch.tv',
        // Matters / Paragraph article YouTube embeds (www and privacy-enhanced).
        'youtube.com',
        '*.youtube.com',
        'youtube-nocookie.com',
        '*.youtube-nocookie.com',
        'https://verify.walletconnect.org',
        // MediaViewerPanel iframes the sandbox page an agent tool call hands
        // back (e.g. https://sb-1uw01wtihd93.vercel.run) for in-chat review.
        'https://*.vercel.run',
        // Google One Tap
        'https://accounts.google.com/gsi/',
        ...EXTRA_SOURCES,
    ];

    // Where <form> submissions may go. Sign-in with Apple / Google / X starts from a fetch()
    // to next-auth (same origin) that answers with the provider URL, but the providers are
    // listed so a redirect after a form post is not reported as a violation.
    const formAction = [
        "'self'",
        'https://appleid.apple.com',
        'https://accounts.google.com',
        'https://api.twitter.com',
        'https://api.x.com',
        'https://twitter.com',
        'https://x.com',
    ];

    const directives = [
        `default-src ${defaultSrc.join(' ')}`,
        `connect-src ${connectSrc.join(' ')}`,
        `script-src ${scriptSrc.join(' ')}`,
        `img-src ${mediaSrc.join(' ')}`,
        `media-src ${mediaSrc.join(' ')}`,
        `style-src ${styleSrc.join(' ')}`,
        `font-src ${fontSrc.join(' ')}`,
        `worker-src ${workerSrc.join(' ')}`,
        `frame-src ${frameSrc.join(' ')}`,
        // who may embed us; mirrors X-Frame-Options: SAMEORIGIN from headers.config.ts
        "frame-ancestors 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        `form-action ${formAction.join(' ')}`,
        `report-uri ${CSP_REPORT_PATH}`,
        `report-to ${CSP_REPORT_GROUP}`,
    ].filter(Boolean);

    return directives.join('; ');
}

/**
 * CSP handler that adds Report-Only CSP header.
 */
export function handleCSP(_request: NextRequest, next: () => NextResponse | undefined) {
    const response = next();

    if (response) {
        const csp = buildCSP();

        const modifiedResponse = new NextResponse(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
        });

        // Names the `report-to` group; without it browsers drop the reports silently.
        modifiedResponse.headers.set('Reporting-Endpoints', `${CSP_REPORT_GROUP}="${CSP_REPORT_PATH}"`);

        if (IS_DEVELOPMENT) {
            modifiedResponse.headers.set('Content-Security-Policy', csp);
        } else {
            modifiedResponse.headers.set('Content-Security-Policy-Report-Only', csp);
        }

        return modifiedResponse;
    }

    return response;
}
