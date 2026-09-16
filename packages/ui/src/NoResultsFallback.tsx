import GhostHoleIcon from '@dimensiondev/assets/ghost.svg';
import { classNames } from '@dimensiondev/utils/classNames';
import type { HTMLProps, ReactNode } from 'react';

export interface NoResultsFallbackProps extends Omit<HTMLProps<HTMLDivElement>, 'size'> {
    message: ReactNode;
    icon?: ReactNode;
    /** 'absolute' centers the fallback over a relatively-positioned parent (e.g. a fixed-height scroll container). 'inline' (default) flows in normal document layout. */
    position?: 'inline' | 'absolute';
    /** Icon size and text weight. 'lg' (default) is the standalone empty-list fallback; 'sm' is a compact variant for smaller containers. */
    size?: 'sm' | 'lg';
}

export function NoResultsFallback({
    icon,
    message,
    className,
    position = 'inline',
    size = 'lg',
    ...rest
}: NoResultsFallbackProps) {
    const isSmall = size === 'sm';
    return (
        <div
            className={classNames(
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
            {icon ?? <GhostHoleIcon width={isSmall ? 100 : 200} height={isSmall ? 70 : 143} className="text-third" />}
            {isSmall ? (
                <p className="text-second mt-1.5">{message}</p>
            ) : (
                <div className="text-medium mt-3 break-all text-center font-bold">{message}</div>
            )}
        </div>
    );
}
