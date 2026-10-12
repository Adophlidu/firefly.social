'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { type ComponentType, memo, type MouseEvent, type ReactNode, type Ref } from 'react';

export interface MentionLinkLinkProps {
    href: string;
    className?: string;
    onClick?: (event: MouseEvent) => void;
    children?: ReactNode;
    ref?: Ref<HTMLAnchorElement>;
}

export interface MentionLinkProps {
    handle: string;
    href: string;
    displayHandle?: string;
    className?: string;
    LinkComponent: ComponentType<MentionLinkLinkProps>;
    /** Forwarded to the anchor so a wrapping Tippy (e.g. apps/web's ProfileTippy) can attach to it. */
    ref?: Ref<HTMLAnchorElement>;
}

export const MentionLink = memo<MentionLinkProps>(function MentionLink({
    handle,
    displayHandle,
    href,
    className,
    LinkComponent,
    ref,
}) {
    if (!handle) return null;
    return (
        <LinkComponent
            ref={ref}
            className={classNames('text-highlight', className)}
            href={href}
            onClick={(event) => event.stopPropagation()}
        >
            @{displayHandle || handle}
        </LinkComponent>
    );
});
