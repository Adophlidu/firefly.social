'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { formatUrl } from '@dimensiondev/utils/formatUrl';
import { isSelfReference } from '@dimensiondev/utils/isLinkMatchingHost';
import { isTopLevelDomain } from '@dimensiondev/utils/isTopLevelDomain';
import { parseUrl } from '@dimensiondev/utils/parseUrl';
import type { ComponentType, MouseEvent, ReactNode } from 'react';
import { memo } from 'react';

export interface ExternalLinkLinkProps {
    href: string;
    title?: string;
    target?: string;
    onClick?: (event: MouseEvent) => void;
    className?: string;
    children?: ReactNode;
}

export interface ExternalLinkProps {
    title: string;
    className?: string;
    /** Rendered inline after the link text, e.g. an external-link arrow icon. Caller-supplied so this package doesn't depend on an icon library. */
    externalIcon?: ReactNode;
    LinkComponent: ComponentType<ExternalLinkLinkProps>;
}

export const ExternalLink = memo<ExternalLinkProps>(function ExternalLink({
    title,
    className,
    externalIcon,
    LinkComponent,
}) {
    if (!title) return null;

    const u = parseUrl(title);
    if (!u || !isTopLevelDomain(u)) return <span>{title}</span>;

    return (
        <LinkComponent
            onClick={(event) => event.stopPropagation()}
            href={u.href}
            title={u.href}
            className={classNames(
                'text-highlight',
                {
                    'hover:underline': !!u,
                },
                className,
            )}
            target={!isSelfReference(u.href) ? '_blank' : '_self'}
        >
            {title ? formatUrl(title, 30) : title}
            {externalIcon}
        </LinkComponent>
    );
});
