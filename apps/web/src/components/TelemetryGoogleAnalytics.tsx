'use client';

import { GoogleAnalytics } from '@next/third-parties/google';
import { memo } from 'react';

import { usePathname } from '#/esm/navigation.js';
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
    const pathname = usePathname();
    if (isEventIframeShellPath(pathname)) return null;
    return <GoogleAnalytics gaId={gaId} />;
});
