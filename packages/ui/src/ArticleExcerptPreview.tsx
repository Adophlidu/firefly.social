'use client';

import { Children, isValidElement, memo, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';

import { remarkCjkFriendlyStrong } from '#/cjkFriendlyStrong.js';

export const ARTICLE_COVER_FRAME_CLASSNAME = 'aspect-[510/260] w-full overflow-hidden rounded-lg bg-lightBg';

const PREVIEW_PLUGINS = [remarkCjkFriendlyStrong];
const BLANK_TEXT = /^[\s\u00a0\u200b]*$/;

function isBlankMarkupChildren(children: ReactNode) {
    const nodes = Children.toArray(children);
    if (nodes.length === 0) return true;

    return nodes.every((child) => {
        if (typeof child === 'string' || typeof child === 'number') {
            return BLANK_TEXT.test(String(child));
        }
        return isValidElement(child) && child.type === 'br';
    });
}

function PreviewInline({ children }: { children?: ReactNode }) {
    if (isBlankMarkupChildren(children)) return null;
    return <span>{children} </span>;
}

function PreviewMark({ children }: { children?: ReactNode }) {
    if (isBlankMarkupChildren(children)) return null;
    return <span>{children}</span>;
}

const PREVIEW_COMPONENTS = {
    p: PreviewInline,
    h1: PreviewInline,
    h2: PreviewInline,
    h3: PreviewInline,
    h4: PreviewInline,
    h5: PreviewInline,
    h6: PreviewInline,
    ul: PreviewInline,
    ol: PreviewInline,
    li: PreviewInline,
    blockquote: PreviewInline,
    pre: PreviewInline,
    strong: PreviewMark,
    em: PreviewMark,
    b: PreviewMark,
    i: PreviewMark,
    hr: () => null,
    img: () => null,
    br: () => ' ',
    a: PreviewMark,
};

export interface ArticleExcerptPreviewProps {
    markdown: string;
}

export const ArticleExcerptPreview = memo(function ArticleExcerptPreview({ markdown }: ArticleExcerptPreviewProps) {
    if (!markdown) return null;

    return (
        <div className={ARTICLE_COVER_FRAME_CLASSNAME}>
            <div className="text-second p-3 text-left text-sm font-normal not-italic leading-[22px] [&_*]:m-0 [&_*]:inline [&_*]:font-normal [&_*]:not-italic">
                <ReactMarkdown remarkPlugins={PREVIEW_PLUGINS} components={PREVIEW_COMPONENTS}>
                    {markdown}
                </ReactMarkdown>
            </div>
        </div>
    );
});
