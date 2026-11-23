import { LinkActionSnackbar } from '@dimensiondev/ui/LinkActionSnackbar';
import { useSnackbar } from '@dimensiondev/ui/Snackbar';
import { useLingui } from '@lingui/react/macro';
import { useCallback } from 'react';

import { type HostSnackbarType, isEmbedded, requestHostEnqueueMessage } from '#/lib/iframeBridge.js';

export interface EnqueueSnackbarOptions {
    variant?: HostSnackbarType;
    /** Secondary line under the title. */
    description?: string;
    /** When set, the toast shows an open-link control for this URL. */
    href?: string;
    /** Label for the `href` control; defaults to "Open link". */
    actionLabel?: string;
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
    const { t } = useLingui();

    return useCallback(
        (message: string, options: EnqueueSnackbarOptions = {}) => {
            const variant = options.variant ?? 'info';
            if (isEmbedded()) {
                requestHostEnqueueMessage(variant, message, {
                    description: options.description,
                    href: options.href,
                    actionLabel: options.actionLabel,
                });
                return;
            }
            if (options.href) {
                enqueueSnackbar(message, {
                    variant,
                    content: (key) => (
                        <LinkActionSnackbar
                            id={key}
                            message={message}
                            description={options.description}
                            href={options.href!}
                            openLabel={options.actionLabel ?? t`Open link`}
                            variant={variant}
                        />
                    ),
                });
                return;
            }
            enqueueSnackbar(message, { variant });
        },
        [enqueueSnackbar, t],
    );
}
