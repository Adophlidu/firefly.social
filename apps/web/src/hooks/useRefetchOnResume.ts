'use client';

import { useRefetchOnResume } from '@dimensiondev/hooks/useRefetchOnResume';

export { useRefetchOnResume };

/** Mounts `useRefetchOnResume` once inside the QueryClientProvider. Renders nothing. */
export function RefetchOnResume() {
    useRefetchOnResume();
    return null;
}
