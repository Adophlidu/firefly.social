import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { t } from '@lingui/core/macro';
import type { ComponentType, HTMLProps, JSX, MouseEvent, ReactNode } from 'react';

import { FilterChip, FilterChips } from '#/FilterChips.js';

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
        <FilterChips
            // Chips never wrap, so a row wider than the screen scrolls instead of widening the page.
            className={cn('no-scrollbar min-w-0 overflow-x-auto px-1.5 pb-1.5 pt-3', className)}
            role="navigation"
            aria-label={t`Tabs`}
            {...rest}
        >
            {sources.map((x, index) => (
                <FilterChip
                    key={index}
                    component={LinkComponent}
                    href={urlResolver(x)}
                    replace
                    selected={source === x}
                    onClick={
                        source === x ? (event: MouseEvent<HTMLAnchorElement>) => handleTabReselect(event) : undefined
                    }
                >
                    {nameResolver(x)}
                </FilterChip>
            ))}
        </FilterChips>
    );
}
