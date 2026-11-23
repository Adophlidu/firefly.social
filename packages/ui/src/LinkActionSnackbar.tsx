'use client';

import { memo, type ReactNode } from 'react';

import { ClickableButton } from '#/ClickableButton.js';
import { SNACKBAR_ACTION_CLASS, SnackbarContent, type SnackbarMessage, useSnackbar } from '#/Snackbar.js';

export interface LinkActionSnackbarProps {
    id: string;
    message: SnackbarMessage;
    /** Second line under the title, e.g. that the URL is on the clipboard. */
    description?: ReactNode;
    href: string;
    openLabel: string;
    variant?: 'default' | 'success' | 'error' | 'warning' | 'info';
    /** Replaces the default new-tab open, e.g. to navigate in-app. */
    onOpen?: (href: string) => void;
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
    onOpen,
}: LinkActionSnackbarProps) {
    const { closeSnackbar } = useSnackbar();

    return (
        <SnackbarContent
            variant={variant}
            description={description}
            action={
                <ClickableButton
                    className={SNACKBAR_ACTION_CLASS}
                    onClick={() => {
                        if (onOpen) {
                            closeSnackbar(id);
                            onOpen(href);
                            return;
                        }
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
