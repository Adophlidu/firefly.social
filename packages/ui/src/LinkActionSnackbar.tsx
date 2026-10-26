'use client';

import { ExternalLinkIcon } from '@dimensiondev/icons/ExternalLinkIcon';
import { memo, type ReactNode } from 'react';

import { IconButton } from '#/IconButton.js';
import { SnackbarContent, type SnackbarMessage,useSnackbar } from '#/Snackbar.js';

export interface LinkActionSnackbarProps {
    id: string;
    message: SnackbarMessage;
    /** Second line under the title, e.g. that the URL is on the clipboard. */
    description?: ReactNode;
    href: string;
    openLabel: string;
    variant?: 'default' | 'success' | 'error' | 'warning' | 'info';
}

/**
 * Success/info toast with a trailing open-link control. Used when a URL was
 * just written to the clipboard and the user may want to open it immediately.
 */
export const LinkActionSnackbar = memo(function LinkActionSnackbar({
    id,
    message,
    description,
    href,
    openLabel,
    variant = 'success',
}: LinkActionSnackbarProps) {
    const { closeSnackbar } = useSnackbar();

    return (
        <SnackbarContent
            variant={variant}
            description={description}
            action={
                <IconButton
                    icon={ExternalLinkIcon}
                    label={openLabel}
                    size="sm"
                    className="hover:bg-snackbarCloseHover active:bg-snackbarCloseHover"
                    iconProps={{ className: '!text-current' }}
                    onClick={() => {
                        window.open(href, '_blank', 'noopener,noreferrer');
                    }}
                />
            }
            onClose={() => closeSnackbar(id)}
        >
            {message}
        </SnackbarContent>
    );
});
