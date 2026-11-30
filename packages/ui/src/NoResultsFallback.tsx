import GhostHoleIcon from '@dimensiondev/assets/ghost.svg';
import { cn } from '@dimensiondev/utils/cn';
import type { ComponentType, HTMLProps, ReactNode, SVGAttributes } from 'react';

export type NoResultsFallbackSize = 'sm' | 'md' | 'lg';

export interface NoResultsFallbackProps extends Omit<HTMLProps<HTMLDivElement>, 'size' | 'action' | 'message'> {
    /**
     * Short title, no period.
     * Empty list: "No posts yet". Search: "No tokens found". Missing page: "Profile not found".
     */
    message: ReactNode;
    /** One sentence under the title, with a period. The next step, not a second title. */
    description?: ReactNode;
    /** One call to action under the text, such as an ActionButton. */
    action?: ReactNode;
    /** 'lg' (default) for a page's main list, 'md' inside a modal, drawer or fixed-height panel, 'sm' inside a card or small widget. */
    size?: NoResultsFallbackSize;
    /** An empty-state picture, sized by `size`. Defaults to the ghost for 'lg'/'md' and to none for 'sm'; `false` hides it. */
    illustration?: ComponentType<SVGAttributes<SVGElement>> | false;
    /** A glyph shown in a round badge instead of the illustration. */
    icon?: ReactNode;
    /** Grow to fill the parent and center vertically, instead of the top padding. */
    fill?: boolean;
}

const SIZES = {
    lg: {
        container: 'py-20',
        illustration: { width: 160, height: 128 },
        // 15px bold title vs 12px regular hint — keep a clear step, not 15/14.
        message: 'text-medium font-bold',
        gap: 'mt-4',
        description: 'text-xs',
        action: 'mt-6',
    },
    md: {
        container: 'py-12',
        illustration: { width: 120, height: 96 },
        message: 'text-sm font-bold',
        gap: 'mt-3',
        description: 'text-xs',
        action: 'mt-4',
    },
    sm: {
        container: 'py-6',
        illustration: { width: 80, height: 64 },
        message: 'text-sm font-medium',
        gap: 'mt-2',
        description: 'text-xs',
        action: 'mt-3',
    },
} as const;

export function NoResultsFallback({
    message,
    description,
    action,
    size = 'lg',
    illustration,
    icon,
    fill = false,
    className,
    ...rest
}: NoResultsFallbackProps) {
    const spec = SIZES[size];
    const Illustration = illustration === false ? null : (illustration ?? (size === 'sm' ? null : GhostHoleIcon));
    const hasGraphic = !!icon || !!Illustration;

    return (
        <div
            className={cn(
                'text-second flex w-full flex-col items-center text-center',
                fill ? 'h-full min-h-0 grow justify-center' : spec.container,
                className,
            )}
            {...rest}
        >
            {icon ? (
                <div className="bg-lightBg grid size-12 place-items-center rounded-full [&>svg]:size-6">{icon}</div>
            ) : Illustration ? (
                <Illustration {...spec.illustration} className="text-illustration opacity-illustration shrink-0" />
            ) : null}
            <div className={cn('text-second break-words', spec.message, hasGraphic ? spec.gap : null)}>{message}</div>
            {description ? (
                <p className={cn('text-second mt-1 max-w-sm font-normal', spec.description)}>{description}</p>
            ) : null}
            {action ? <div className={spec.action}>{action}</div> : null}
        </div>
    );
}
