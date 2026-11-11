// Imported by next.config.ts, so no `#/` imports here.

/**
 * The chat is served under firefly.social/chat-iframe, so this resolves to the
 * apps/web beacon route (apps/web/src/app/api/beacon/csp/route.ts).
 */
export const CSP_REPORT_PATH = '/api/beacon/csp';
export const CSP_REPORT_GROUP = 'csp-endpoint';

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
 * output, so a prompt injection can make the page request any host; these
 * directives report every host the chat reaches outside the first-party set,
 * which tells us what an enforced policy has to allow (audit #11815, M7).
 */
export function buildReportOnlyCsp(eveHost: string): string {
    const eve = originOf(eveHost);
    const connectSrc = ["'self'", 'blob:', ...FIRST_PARTY, ...(eve ? [eve] : [])];
    // Link chip favicons come from Google's favicon service.
    const imgSrc = ["'self'", 'data:', 'blob:', ...FIRST_PARTY, 'https://www.google.com'];

    return [
        `connect-src ${[...new Set(connectSrc)].join(' ')}`,
        `img-src ${imgSrc.join(' ')}`,
        `report-uri ${CSP_REPORT_PATH}`,
        `report-to ${CSP_REPORT_GROUP}`,
    ].join('; ');
}
