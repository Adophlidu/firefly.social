import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { t } from '@lingui/core/macro';
import type { ComponentType, HTMLProps, JSX, MouseEvent, ReactNode } from 'react';

export interface SourceNavLinkProps {
    href: string;
    replace?: boolean;
    className?: string;
    'aria-current'?: 'page' | undefined;
    onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
    children?: ReactNode;
}

type SourceNavProps<T> = {
    sources: T[];
    source: T;
    urlResolver: (source: T) => string;
    nameResolver: (source: T) => string | JSX.Element;
    LinkComponent: ComponentType<SourceNavLinkProps>;
} & HTMLProps<HTMLDivElement>;

export function SourceNav<T>({
    source,
    sources,
    urlResolver,
    className,
    nameResolver,
    LinkComponent,
    ...rest
}: SourceNavProps<T>) {
    if (!sources) return null;
    return (
        <nav className={cn('flex space-x-2 px-1.5 pb-1.5 pt-3', className)} aria-label={t`Tabs`} {...rest}>
            {sources.map((x, index) => (
                <LinkComponent
                    key={index}
                    href={urlResolver(x)}
                    replace
                    className={cn(
                        'flex h-6 cursor-pointer list-none justify-center rounded-md px-1.5 text-xs leading-6 lg:flex-initial lg:justify-start',
                        source === x
                            ? 'bg-highlightSelected dark:bg-lightHighlight dark:text-main text-white'
                            : 'bg-thirdMain text-second hover:text-highlight',
                    )}
                    aria-current={source === x ? 'page' : undefined}
                    onClick={source === x ? (event) => handleTabReselect(event) : undefined}
                >
                    {nameResolver(x)}
                </LinkComponent>
            ))}
        </nav>
    );
}
