import { LinkActionSnackbar } from '@dimensiondev/ui/LinkActionSnackbar';
import type { SnackbarMessage } from '@dimensiondev/ui/Snackbar';
import { t } from '@lingui/core/macro';

import { enqueueInfoMessage, enqueueSuccessMessage, type MessageOptions } from '#/helpers/enqueueMessage.js';

interface LinkMessageOptions extends MessageOptions {
    href: string;
    description?: string;
    /** Defaults to "Open link". */
    actionLabel?: string;
    /** Replaces the default new-tab open. */
    onOpen?: (href: string) => void;
}

/**
 * Success/info toast with an open-link action. Used when a URL was just
 * written to the clipboard (e.g. a chat share link from the iframe bridge).
 */
export function enqueueLinkSuccessMessage(message: SnackbarMessage, options: LinkMessageOptions) {
    const { href, description, actionLabel, onOpen, ...rest } = options;
    enqueueSuccessMessage(message, {
        ...rest,
        content: (key) => (
            <LinkActionSnackbar
                id={key}
                message={message}
                description={description}
                href={href}
                openLabel={actionLabel ?? t`Open link`}
                variant="success"
                onOpen={onOpen}
            />
        ),
    });
}

export function enqueueLinkInfoMessage(message: SnackbarMessage, options: LinkMessageOptions) {
    const { href, description, actionLabel, onOpen, ...rest } = options;
    enqueueInfoMessage(message, {
        ...rest,
        content: (key) => (
            <LinkActionSnackbar
                id={key}
                message={message}
                description={description}
                href={href}
                openLabel={actionLabel ?? t`Open link`}
                variant="info"
                onOpen={onOpen}
            />
        ),
    });
}
