'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { type HTMLAttributes, memo } from 'react';

export type AlertVariant = 'default' | 'warn' | 'danger';

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
    variant?: AlertVariant;
}

const VARIANT_CLASS_NAME: Record<AlertVariant, string> = {
    default: 'border-line bg-primaryBottom [&>svg]:text-main',
    warn: 'border-warn/30 bg-warn/5 [&>svg]:text-warn [&>[data-slot=alert-title]]:text-warn',
    danger: 'border-danger/30 bg-danger/5 [&>svg]:text-danger [&>[data-slot=alert-title]]:text-danger',
};

/**
 * A static callout inside the page flow, after shadcn's Alert: an optional leading icon,
 * then AlertTitle and/or AlertDescription, an optional AlertAction (on the right, or on its own row
 * with `placement="bottom"`), and an optional AlertDismiss in the top-right corner.
 */
export const Alert = memo<AlertProps>(function Alert({ variant = 'default', className, ...rest }) {
    return (
        <div
            role="alert"
            data-slot="alert"
            {...rest}
            className={cn(
                'text-main relative grid w-full grid-cols-[1fr] items-start gap-x-3 gap-y-0.5 rounded-xl border px-4 py-3 text-left text-sm',
                'has-[>svg]:grid-cols-[auto_1fr]',
                // From 480px an end-placed action gets its own right column; below that it wraps under the text.
                'min-[480px]:has-[>[data-slot=alert-action][data-placement=end]]:grid-cols-[1fr_auto]',
                'min-[480px]:has-[>svg]:has-[>[data-slot=alert-action][data-placement=end]]:grid-cols-[auto_1fr_auto]',
                // The icon spans both text rows; title and description fill the text column.
                '[&>svg]:col-start-1 [&>svg]:row-span-2 [&>svg]:row-start-1 [&>svg]:mt-0.5 [&>svg]:shrink-0',
                "[&>svg:not([class*='size-'])]:size-4",
                // AlertDismiss sits over the top-right corner; keep the text and action clear of it.
                'has-[>[data-slot=alert-dismiss]]:pr-10',
                VARIANT_CLASS_NAME[variant],
                className,
            )}
        />
    );
});

export const AlertTitle = memo<HTMLAttributes<HTMLDivElement>>(function AlertTitle({ className, ...rest }) {
    return (
        <div
            data-slot="alert-title"
            {...rest}
            className={cn('min-w-0 font-semibold leading-5 [&_a]:underline [&_a]:underline-offset-2', className)}
        />
    );
});

export const AlertDescription = memo<HTMLAttributes<HTMLDivElement>>(function AlertDescription({ className, ...rest }) {
    return (
        <div
            data-slot="alert-description"
            {...rest}
            className={cn('text-second min-w-0 leading-5 [&_a]:underline [&_a]:underline-offset-2', className)}
        />
    );
});

export interface AlertActionProps extends HTMLAttributes<HTMLDivElement> {
    /** `end`: on the right from 480px, under the text below. `bottom`: always its own row under the description. */
    placement?: 'end' | 'bottom';
}

export const AlertAction = memo<AlertActionProps>(function AlertAction({ placement = 'end', className, ...rest }) {
    return (
        <div
            data-slot="alert-action"
            data-placement={placement}
            {...rest}
            className={cn(
                // Always the last column, i.e. the text column when it sits under the text.
                'col-start-[-2] mt-2 flex items-center gap-2',
                placement === 'end'
                    ? 'min-[480px]:row-span-2 min-[480px]:row-start-1 min-[480px]:mt-0 min-[480px]:self-center'
                    : undefined,
                className,
            )}
        />
    );
});

export type AlertDismissProps = Omit<IconButtonProps, 'icon' | 'size' | 'shape'>;

/**
 * The close button of a dismissible Alert, pinned to its top-right corner at every width so it never
 * wraps with AlertAction. `label` is the accessible name, such as "Dismiss".
 */
export const AlertDismiss = memo<AlertDismissProps>(function AlertDismiss({ className, ...rest }) {
    return (
        // Centred on the first text line: top-2 + 28px box puts its middle at py-3 + half of leading-5.
        <div data-slot="alert-dismiss" className="absolute right-2 top-2">
            <IconButton {...rest} icon={CloseIcon} size="sm" className={className} />
        </div>
    );
});
