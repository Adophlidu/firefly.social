import GhostHoleIcon from '@dimensiondev/assets/ghost.svg';
import { cn } from '@dimensiondev/utils/cn';
import type { HTMLProps, ReactNode } from 'react';

export interface NoResultsFallbackProps extends Omit<HTMLProps<HTMLDivElement>, 'size' | 'action'> {
    message: ReactNode;
    /** Replaces the ghost illustration; `false` renders the text alone. */
    icon?: ReactNode | false;
    /** A secondary line under the message. */
    description?: ReactNode;
    /** A call to action under the text, such as an ActionButton. */
    action?: ReactNode;
    /** For an app whose design spec sets its own caption style. */
    messageClassName?: string;
    /** 'absolute' centers the fallback over a relatively-positioned parent (e.g. a fixed-height scroll container). 'inline' (default) flows in normal document layout. */
    position?: 'inline' | 'absolute';
    /** Icon size and text weight. 'lg' (default) is the standalone empty-list fallback; 'sm' is a compact variant for smaller containers. */
    size?: 'sm' | 'lg';
}

export function NoResultsFallback({
    icon,
    message,
    description,
    action,
    messageClassName,
    className,
    position = 'inline',
    size = 'lg',
    ...rest
}: NoResultsFallbackProps) {
    const isSmall = size === 'sm';
    return (
        <div
            className={cn(
                'flex flex-col items-center',
                isSmall ? 'text-second justify-center gap-3' : 'text-secondary py-12',
                {
                    'absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 transform-gpu whitespace-nowrap p-[2px]':
                        position === 'absolute',
                },
                className,
            )}
            {...rest}
        >
            {icon === false
                ? null
                : (icon ?? (
                      <GhostHoleIcon width={isSmall ? 100 : 200} height={isSmall ? 70 : 143} className="text-third" />
                  ))}
            {isSmall ? (
                <p className={cn('text-second', icon === false ? null : 'mt-1.5', messageClassName)}>{message}</p>
            ) : (
                <div
                    className={cn(
                        'text-medium break-words text-center font-bold',
                        icon === false ? null : 'mt-3',
                        messageClassName,
                    )}
                >
                    {message}
                </div>
            )}
            {description ? <p className="text-second mt-1 text-center text-sm">{description}</p> : null}
            {action ? <div className={isSmall ? 'mt-1' : 'mt-6'}>{action}</div> : null}
        </div>
    );
}
