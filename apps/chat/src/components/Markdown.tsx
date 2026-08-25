'use client';

import { Markdown as UiMarkdown } from '@dimensiondev/ui/Markdown';
import { memo } from 'react';

import { MarkdownLink } from '#/components/MarkdownLink.js';

interface MarkdownProps {
    children: string;
    streaming?: boolean;
}

/** Shared renderer plus this app's worker-backed link preview overlay. */
export const Markdown = memo(function Markdown({ children, streaming = false }: MarkdownProps) {
    return (
        <UiMarkdown streaming={streaming} LinkComponent={MarkdownLink}>
            {children}
        </UiMarkdown>
    );
});
