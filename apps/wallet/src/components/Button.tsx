import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { type ButtonHTMLAttributes, forwardRef } from 'react';

// Not exported: nothing outside this file names them, and `ButtonVariantOptions` below
// -- which is exported -- already carries them into every caller's type.
type ButtonVariant = 'default' | 'primary' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link' | 'danger';
type ButtonSize = 'default' | 'sm' | 'lg' | 'icon';
type ButtonColorPattern = 'danger' | 'success' | 'purple';

const BASE_CLASS =
    'inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0';

const VARIANT_CLASS: Record<ButtonVariant, string> = {
    default: 'bg-primary text-primary-foreground shadow hover:bg-primary/90',
    primary: 'bg-main text-primaryBottom shadow hover:bg-main/90',
    destructive: 'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90',
    outline: 'border border-input bg-transparent shadow-sm hover:bg-accent hover:text-accent-foreground',
    secondary: 'bg-lightBg text-secondary-foreground shadow-sm hover:bg-lightBg/80',
    ghost: 'hover:bg-accent hover:text-accent-foreground',
    link: 'text-primary underline-offset-4 hover:underline',
    danger: 'bg-danger text-bg shadow hover:bg-danger/90 dark:text-white dark:hover:bg-danger/90',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
    default: 'h-9 px-4 py-2',
    sm: 'h-8 rounded-md px-3 text-xs',
    lg: 'h-10 rounded-md px-8',
    icon: 'h-9 w-9',
};

const COLOR_PATTERN_CLASS: Record<ButtonColorPattern, string> = {
    danger: 'bg-predictionFail hover:bg-predictionFail text-white',
    success: 'bg-predictionSuccess hover:bg-predictionSuccess text-white',
    purple: 'bg-highlight text-white',
};

export interface ButtonVariantOptions {
    variant?: ButtonVariant | null;
    size?: ButtonSize | null;
    colorPattern?: ButtonColorPattern | null;
    rounded?: boolean | null;
    className?: string;
}

/**
 * Class list of a Button, for the few call sites that need the button look on a
 * non-button element (a link, for instance). Mirrors the former cva variant map:
 * base -> variant -> size -> colorPattern -> rounded -> caller className, merged
 * with tailwind-merge so a later group still overrides an earlier conflicting one.
 */
export function buttonVariants({ variant, size, colorPattern, rounded, className }: ButtonVariantOptions = {}) {
    return cn(
        BASE_CLASS,
        VARIANT_CLASS[variant ?? 'default'],
        SIZE_CLASS[size ?? 'default'],
        colorPattern ? COLOR_PATTERN_CLASS[colorPattern] : undefined,
        rounded ? 'rounded-full' : 'rounded-md',
        className,
    );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonVariantOptions {
    loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    { className, variant, rounded, size, colorPattern, loading = false, children, ...props },
    ref,
) {
    return (
        <ClickableButton
            // Keep the plain <button> semantics this component had before: no
            // preventDefault/stopPropagation, no forced outline-none.
            enableDefault
            enablePropagate
            enableOutline
            {...props}
            className={buttonVariants({ variant, size, rounded, colorPattern, className })}
            ref={ref}
        >
            {loading ? <LoadingIcon /> : children}
        </ClickableButton>
    );
});
