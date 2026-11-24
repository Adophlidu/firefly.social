'use client';

import { memo } from 'react';

import { usePathname } from '#/esm/navigation.js';
import { Script } from '#/esm/Script.js';
import { isEventIframeShellPath } from '#/helpers/isEventIframeShellPath.js';

interface TelemetryGoogleAnalyticsProps {
    gaId: string;
}

/**
 * Loads GA for every surface. On `/event/*` chrome shells the embedded campaign iframe
 * owns the page_view, so the shell loads GA without one and only sends its own events
 * (e.g. the compose `*_send_success` after a campaign share).
 *
 * The inline init queues `js`/`config` on `dataLayer` right after hydration, and `gtag()`
 * calls keep queueing there; gtag.js itself (~170 kB) loads on idle and drains the queue.
 */
export const TelemetryGoogleAnalytics = memo(function TelemetryGoogleAnalytics({
    gaId,
}: TelemetryGoogleAnalyticsProps) {
    const pathname = usePathname();
    const config = isEventIframeShellPath(pathname)
        ? `${JSON.stringify(gaId)}, { send_page_view: false }`
        : JSON.stringify(gaId);

    return (
        <>
            <Script
                id="_next-ga-init"
                dangerouslySetInnerHTML={{
                    __html: `
          window['dataLayer'] = window['dataLayer'] || [];
          function gtag(){window['dataLayer'].push(arguments);}
          gtag('js', new Date());

          gtag('config', ${config});`,
                }}
            />
            <Script
                id="_next-ga"
                strategy="lazyOnload"
                src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`}
            />
        </>
    );
});
