'use client';

import { LoadErrorFallback, type LoadErrorFallbackProps } from '@dimensiondev/ui/LoadErrorFallback';

function noop() {}

/** LoadErrorFallback with a no-op Retry, so server-rendered catalog pages can show the button. */
export function LoadErrorFallbackDemo(props: Omit<LoadErrorFallbackProps, 'onRetry'>) {
    return <LoadErrorFallback {...props} onRetry={noop} />;
}
