import { CheckCircleIcon } from '@dimensiondev/icons/CheckCircleIcon';
import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { MoreCircleIcon } from '@dimensiondev/icons/MoreCircleIcon';
import { t } from '@lingui/core/macro';
import { memo, type ReactNode } from 'react';

export type WalletSnackbarVariant = 'success' | 'error' | 'loading';

export interface WalletSnackbarAction {
    label: ReactNode;
    onClick: () => void;
}

export interface WalletSnackbarProps {
    variant: WalletSnackbarVariant;
    message?: ReactNode;
    description?: ReactNode;
    action?: WalletSnackbarAction;
    /** Renders the close button. Only loading snackbars owning a toast id used to show one. */
    dismissible?: boolean;
    onDismiss: () => void;
}

function VariantIcon({ variant }: { variant: WalletSnackbarVariant }) {
    // -1px start margin mirrors the previous toast library's icon-svg rule in LTR.
    switch (variant) {
        case 'success':
            return (
                <CheckCircleIcon
                    variant="filled"
                    className="-ml-px size-5 shrink-0 text-success"
                    width={20}
                    height={20}
                />
            );
        case 'error':
            return (
                <CloseCircleIcon
                    variant="filled"
                    className="-ml-px size-5 shrink-0 text-danger"
                    width={20}
                    height={20}
                />
            );
        case 'loading':
            return (
                <MoreCircleIcon
                    variant="filled"
                    className="-ml-px size-5 shrink-0 text-primary"
                    width={20}
                    height={20}
                />
            );
    }
}

/**
 * The wallet-flavoured snackbar card, rendered through the shared SnackbarProvider's
 * `content` option so the wallet keeps its own surface, icons and close affordance.
 *
 * The geometry reproduces what the previous toast library actually painted rather than
 * what the wallet's `toastOptions.classNames` asked for: its own two-attribute selectors
 * outranked a single Tailwind class, so its padding (16px), gap (6px), font-size (13px),
 * shadow (0 4px 12px rgba(0,0,0,.1)), radius (12px) and its title (500 / 1.5),
 * description (400 / 1.4, #3f3f3f in light and `var(--color-second)` in dark), icon and
 * action-button metrics are the ones users saw. Only `background` and `color` fell
 * through to `bg-primaryBottom` / `text-main`, because the library pointed its surface
 * variables at bare HSL component tokens (`0 0% 100%`), making those declarations
 * invalid. Width comes from outside: under a 600px viewport every toast was sized
 * `calc(100% - 2 * 16px)`, which the provider's `inset-x-4` container reproduces.
 * See the commit that introduced this file for the full rule-by-rule mapping.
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
        <div className="flex w-full items-center gap-1.5 rounded-xl border border-transparent bg-primaryBottom p-4 text-[13px] text-main shadow-[0_4px_12px_rgba(0,0,0,0.1)]">
            {/* The old icon slot: a 16px box with -3px / 4px side margins that the 20px icon overflows */}
            <span className="ml-[-3px] mr-1 flex size-4 shrink-0 items-center justify-start">
                <VariantIcon variant={variant} />
            </span>
            {/* The old content slot: a column with a 2px gap */}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex w-full items-center gap-2 font-medium leading-normal">
                    <div className="min-w-0 flex-1">{message}</div>
                    {dismissible ? (
                        <button
                            type="button"
                            className="shrink-0 cursor-pointer rounded p-0.5 text-main outline-none"
                            aria-label={t`Dismiss`}
                            onPointerDown={(event) => event.stopPropagation()}
                            onClick={(event) => {
                                event.stopPropagation();
                                onDismiss();
                            }}
                        >
                            <CloseIcon width={16} height={16} />
                        </button>
                    ) : null}
                </div>
                {description ? (
                    <div className="font-normal leading-[1.4] text-[#3f3f3f] dark:text-second">{description}</div>
                ) : null}
            </div>
            {action ? (
                // No colour of its own: sonner's `[data-button]` set `color: var(--normal-bg)`,
                // which resolved to bare HSL components and was dropped as invalid, so the label
                // inherited the card's `text-main`. Inheriting keeps that pixel-for-pixel.
                <button
                    type="button"
                    className="flex h-6 shrink-0 cursor-pointer items-center rounded bg-primary px-2 text-xs font-medium outline-none"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                        event.stopPropagation();
                        action.onClick();
                        onDismiss();
                    }}
                >
                    {action.label}
                </button>
            ) : null}
        </div>
    );
});
