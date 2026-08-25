'use client';

import { MarkdownLink as UiMarkdownLink } from '@dimensiondev/ui/MarkdownLink';
import { markdownLinkView } from '@dimensiondev/ui/markdownLinkView';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import { type ComponentPropsWithoutRef, memo, type ReactNode } from 'react';

import { useLinkPreview } from '#/hooks/useLinkPreview.js';
import { overlayLinkPreview } from '#/lib/linkPreview.js';

const IS_MOBILE_DEVICE = getMobileDevice() !== 'unknown';

interface MarkdownLinkProps extends Omit<ComponentPropsWithoutRef<'a'>, 'href' | 'title'> {
    href: string;
    title?: string;
    children: ReactNode;
    label: string;
}

export const MarkdownLink = memo(function MarkdownLink({ href, title, children, label, ...props }: MarkdownLinkProps) {
    const local = markdownLinkView(href, label, title);
    const canPreview =
        local !== null && !local.cite && !IS_MOBILE_DEVICE && (href.startsWith('http:') || href.startsWith('https:'));
    const fetched = useLinkPreview(href, canPreview);
    const view = local ? overlayLinkPreview(local, fetched) : null;
    return (
        <UiMarkdownLink href={href} title={title} label={label} view={view} {...props}>
            {children}
        </UiMarkdownLink>
    );
});
