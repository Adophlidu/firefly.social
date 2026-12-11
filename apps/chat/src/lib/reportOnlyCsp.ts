// Imported by next.config.ts, so no `#/` imports here.

const FIRST_PARTY = [
    'https://firefly.social',
    'https://*.firefly.social',
    'https://*.firefly.land',
    'https://*.r2d2.to',
];

function originOf(url: string): string | null {
    try {
        return new URL(url).origin;
    } catch {
        return null;
    }
}

/**
 * Report-only `connect-src` / `img-src` for the chat. Assistant replies are model
 * output, so a prompt injection can make the page request any host; violations
 * show in the browser console (no report endpoint) (audit #11815, M7).
 */
export function buildReportOnlyCsp(eveHost: string): string {
    const eve = originOf(eveHost);
    const connectSrc = ["'self'", 'blob:', ...FIRST_PARTY, ...(eve ? [eve] : [])];
    // Citation / source favicons: Favicon V2 on gstatic, then legacy s2.
    const imgSrc = ["'self'", 'data:', 'blob:', ...FIRST_PARTY, 'https://t0.gstatic.com', 'https://www.google.com'];

    return [`connect-src ${[...new Set(connectSrc)].join(' ')}`, `img-src ${imgSrc.join(' ')}`].join('; ');
}
