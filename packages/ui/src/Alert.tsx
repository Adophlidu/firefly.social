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
 * then AlertTitle and/or AlertDescription, and an optional AlertAction on the right.
 */
export const Alert = memo<AlertProps>(function Alert({ variant = 'default', className, ...rest }) {
    return (
        <div
            role="alert"
            data-slot="alert"
            {...rest}
            className={cn(
                'text-main grid w-full grid-cols-[1fr] items-start gap-x-3 gap-y-0.5 rounded-xl border px-4 py-3 text-left text-sm',
                'has-[>svg]:grid-cols-[auto_1fr]',
                // From 480px the action gets its own right column; below that it wraps under the text.
                'min-[480px]:has-[>[data-slot=alert-action]]:grid-cols-[1fr_auto]',
                'min-[480px]:has-[>svg]:has-[>[data-slot=alert-action]]:grid-cols-[auto_1fr_auto]',
                // The icon spans both text rows; title and description fill the text column.
                '[&>svg]:col-start-1 [&>svg]:row-span-2 [&>svg]:row-start-1 [&>svg]:mt-0.5 [&>svg]:shrink-0',
                "[&>svg:not([class*='size-'])]:size-4",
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

export const AlertAction = memo<HTMLAttributes<HTMLDivElement>>(function AlertAction({ className, ...rest }) {
    return (
        <div
            data-slot="alert-action"
            {...rest}
            className={cn(
                // Always the last column: under the text below 480px, spanning both text rows from 480px.
                'col-start-[-2] mt-2 flex items-center gap-2 min-[480px]:row-span-2 min-[480px]:row-start-1 min-[480px]:mt-0 min-[480px]:self-center',
                className,
            )}
        />
    );
});
