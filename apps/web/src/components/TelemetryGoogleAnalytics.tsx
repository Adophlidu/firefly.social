'use client';

import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';
import { GoogleAnalytics } from '@next/third-parties/google';
import { usePathname } from 'next/navigation.js';
import { memo } from 'react';

import { isEventIframeShellPath } from '#/helpers/isEventIframeShellPath.js';

interface TelemetryGoogleAnalyticsProps {
    gaId: string;
}

/**
 * Loads GA for real browser surfaces. Skips `/event/*` chrome shells whose
 * embedded campaign iframe already reports to the same property.
 */
export const TelemetryGoogleAnalytics = memo(function TelemetryGoogleAnalytics({
    gaId,
}: TelemetryGoogleAnalyticsProps) {
    const pathname = stripLocalePathname(usePathname() ?? '');
    if (isEventIframeShellPath(pathname)) return null;
    return <GoogleAnalytics gaId={gaId} />;
});
