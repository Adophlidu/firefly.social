'use client';

import { LinkActionSnackbar } from '@dimensiondev/ui/LinkActionSnackbar';
import { SnackbarContent, SnackbarProvider, useSnackbar } from '@dimensiondev/ui/Snackbar';
import { memo } from 'react';

function SnackbarTriggers() {
    const { enqueueSnackbar } = useSnackbar();
    return (
        <div className="flex flex-wrap gap-2">
            <button
                type="button"
                className="rounded-lg border border-secondaryLine px-3 py-1.5 text-sm"
                onClick={() => enqueueSnackbar('Changes saved', { variant: 'success' })}
            >
                Success
            </button>
            <button
                type="button"
                className="rounded-lg border border-secondaryLine px-3 py-1.5 text-sm"
                onClick={() => enqueueSnackbar('Something went wrong', { variant: 'error' })}
            >
                Error
            </button>
            <button
                type="button"
                className="rounded-lg border border-secondaryLine px-3 py-1.5 text-sm"
                onClick={() => enqueueSnackbar('Check your connection', { variant: 'warning' })}
            >
                Warning
            </button>
        </div>
    );
}

export const SnackbarDemo = memo(function SnackbarDemo() {
    return (
        <SnackbarProvider
            maxSnack={3}
            autoHideDuration={3000}
            anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
            classes={{}}
        >
            <div className="flex flex-col gap-4">
                <SnackbarTriggers />
                <div className="flex flex-col gap-2">
                    <SnackbarContent variant="success">Changes saved</SnackbarContent>
                    <SnackbarContent variant="error">Something went wrong</SnackbarContent>
                    <SnackbarContent variant="warning">Check your connection</SnackbarContent>
                    <SnackbarContent variant="info">A new version is available</SnackbarContent>
                    <SnackbarContent variant="default" description="It goes out at 9:00 AM." onClose={() => {}}>
                        Post scheduled
                    </SnackbarContent>
                    <LinkActionSnackbar
                        id="demo-link"
                        message="Share link copied"
                        description="The link is on your clipboard."
                        href="https://firefly.social"
                        openLabel="Open link"
                    />
                </div>
            </div>
        </SnackbarProvider>
    );
});
