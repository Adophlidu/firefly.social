'use client';

import { MarkdownLink as UiMarkdownLink } from '@dimensiondev/ui/MarkdownLink';
import { markdownLinkView } from '@dimensiondev/ui/markdownLinkView';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import { type ComponentPropsWithoutRef, memo, type ReactNode, useState } from 'react';

import { useLinkPreview } from '#/hooks/useLinkPreview.js';
import { overlayLinkPreview } from '#/lib/linkPreview.js';

const IS_MOBILE_DEVICE = getMobileDevice() !== 'unknown';

interface MarkdownLinkProps extends Omit<ComponentPropsWithoutRef<'a'>, 'href' | 'title'> {
    href: string;
    title?: string;
    children: ReactNode;
    label: string;
}

export const MarkdownLink = memo(function MarkdownLink({
    href,
    title,
    children,
    label,
    onMouseEnter,
    onFocus,
    ...props
}: MarkdownLinkProps) {
    // Links in a reply are written by the model, so a prompt injection could put data in one.
    // Ask the preview worker only once the user points at the link, never on render.
    const [wanted, setWanted] = useState(false);
    const local = markdownLinkView(href, label, title);
    const canPreview =
        local !== null && !local.cite && !IS_MOBILE_DEVICE && (href.startsWith('http:') || href.startsWith('https:'));
    const fetched = useLinkPreview(href, canPreview && wanted);
    const view = local ? overlayLinkPreview(local, fetched) : null;
    return (
        <UiMarkdownLink
            href={href}
            title={title}
            label={label}
            view={view}
            {...props}
            onMouseEnter={(event) => {
                onMouseEnter?.(event);
                setWanted(true);
            }}
            onFocus={(event) => {
                onFocus?.(event);
                setWanted(true);
            }}
        >
            {children}
        </UiMarkdownLink>
    );
});
