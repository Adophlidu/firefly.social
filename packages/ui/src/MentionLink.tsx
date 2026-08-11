'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { type ComponentType, memo, type MouseEvent, type ReactNode } from 'react';

export interface MentionLinkLinkProps {
    href: string;
    className?: string;
    onClick?: (event: MouseEvent) => void;
    children?: ReactNode;
}

export interface MentionLinkProps {
    handle: string;
    href: string;
    displayHandle?: string;
    className?: string;
    LinkComponent: ComponentType<MentionLinkLinkProps>;
}

export const MentionLink = memo<MentionLinkProps>(function MentionLink({
    handle,
    displayHandle,
    href,
    className,
    LinkComponent,
}) {
    if (!handle) return null;
    return (
        <LinkComponent
            className={classNames('text-highlight', className)}
            href={href}
            onClick={(event) => event.stopPropagation()}
        >
            @{displayHandle || handle}
        </LinkComponent>
    );
});
