import { useSnackbar } from '@dimensiondev/ui/Snackbar';
import { useEffect } from 'react';

import { setSnackbarHandle } from '#/helpers/snackbarBridge.js';

/**
 * Publishes the mounted provider handle so module-level helpers such as
 * `enqueueErrorMessage` can open snackbars from outside the React tree.
 */
export function SnackbarBridge() {
    const snackbar = useSnackbar();

    useEffect(() => {
        setSnackbarHandle(snackbar);
        return () => {
            setSnackbarHandle(null);
        };
    }, [snackbar]);

    return null;
}
