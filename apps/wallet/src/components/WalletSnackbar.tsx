import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { SNACKBAR_ACTION_CLASS, SnackbarContent } from '@dimensiondev/ui/Snackbar';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

export type WalletSnackbarVariant = 'success' | 'error' | 'warning' | 'loading';

export interface WalletSnackbarAction {
    label: ReactNode;
    onClick: () => void;
}

export interface WalletSnackbarProps {
    variant: WalletSnackbarVariant;
    message?: ReactNode;
    description?: ReactNode;
    action?: WalletSnackbarAction;
    /** Renders the close button. Only loading snackbars owning a toast id show one. */
    dismissible?: boolean;
    onDismiss: () => void;
}

/**
 * The wallet's snackbar, drawn with the shared SnackbarContent so it matches apps/web.
 * Loading uses the default variant with a spinner in place of the variant icon. Width comes
 * from the provider's `inset-x-4` container, so the card stretches instead of using the
 * shared 300-560px range.
 */
export const WalletSnackbar = memo(function WalletSnackbar({
    variant,
    message,
    description,
    action,
    dismissible,
    onDismiss,
}: WalletSnackbarProps) {
    return (
        <SnackbarContent
            variant={variant === 'loading' ? 'default' : variant}
            icon={variant === 'loading' ? <LoadingIcon /> : undefined}
            className="w-full min-w-0 max-w-none"
            description={description}
            action={
                action ? (
                    <button
                        type="button"
                        className={cn(
                            SNACKBAR_ACTION_CLASS,
                            'flex cursor-pointer items-center outline-none focus-visible:ring-2 focus-visible:ring-highlight/40',
                        )}
                        onPointerDown={(event) => event.stopPropagation()}
                        onClick={(event) => {
                            event.stopPropagation();
                            action.onClick();
                            onDismiss();
                        }}
                    >
                        {action.label}
                    </button>
                ) : undefined
            }
            onClose={dismissible ? onDismiss : undefined}
        >
            {message}
        </SnackbarContent>
    );
});
