import { useSnackbar } from '@dimensiondev/ui/Snackbar';
import { useCallback } from 'react';

import { type HostSnackbarType, isEmbedded, requestHostEnqueueMessage } from '#/lib/iframeBridge.js';

export interface EnqueueSnackbarOptions {
    variant?: HostSnackbarType;
}

/**
 * Where a snackbar goes depends on where this app runs. Embedded in a host
 * page, it asks the host to show it (a toast drawn inside the iframe is
 * clipped to the frame's box and lands wherever the frame sits). Standalone,
 * it falls back to this app's own SnackbarProvider at the top-right corner.
 * Decided per call rather than once on mount, so a hydrating render that has
 * not read `window` yet cannot pin the wrong target.
 */
export function useEnqueueSnackbar() {
    const { enqueueSnackbar } = useSnackbar();

    return useCallback(
        (message: string, options: EnqueueSnackbarOptions = {}) => {
            const variant = options.variant ?? 'info';
            if (isEmbedded()) {
                requestHostEnqueueMessage(variant, message);
                return;
            }
            enqueueSnackbar(message, { variant });
        },
        [enqueueSnackbar],
    );
}
