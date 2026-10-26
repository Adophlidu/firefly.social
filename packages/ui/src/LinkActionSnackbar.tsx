'use client';

import { memo, type ReactNode } from 'react';

import { ClickableButton } from '#/ClickableButton.js';
import { SnackbarContent, type SnackbarMessage, useSnackbar } from '#/Snackbar.js';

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
 * Success/info toast with a trailing open-link pill. Used when a URL was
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
                <ClickableButton
                    className="hover:bg-snackbarCloseHover h-7 shrink-0 rounded-full border border-current px-3 text-xs font-bold text-current"
                    onClick={() => {
                        window.open(href, '_blank', 'noopener,noreferrer');
                    }}
                >
                    {openLabel}
                </ClickableButton>
            }
            onClose={() => closeSnackbar(id)}
        >
            {message}
        </SnackbarContent>
    );
});
