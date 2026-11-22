'use client';

import { GoogleAnalytics } from '@next/third-parties/google';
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
 * The script ids match `GoogleAnalytics`, so whichever renders first is the only init.
 */
export const TelemetryGoogleAnalytics = memo(function TelemetryGoogleAnalytics({
    gaId,
}: TelemetryGoogleAnalyticsProps) {
    const pathname = usePathname();
    if (!isEventIframeShellPath(pathname)) return <GoogleAnalytics gaId={gaId} />;

    return (
        <>
            <Script
                id="_next-ga-init"
                dangerouslySetInnerHTML={{
                    __html: `
          window['dataLayer'] = window['dataLayer'] || [];
          function gtag(){window['dataLayer'].push(arguments);}
          gtag('js', new Date());

          gtag('config', ${JSON.stringify(gaId)}, { send_page_view: false });`,
                }}
            />
            <Script id="_next-ga" src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} />
        </>
    );
});
