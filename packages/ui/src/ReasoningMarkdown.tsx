'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { type ComponentPropsWithoutRef, memo, useCallback, useLayoutEffect, useRef } from 'react';
import ReactMarkdown, { type Components, type ExtraProps } from 'react-markdown';
import remarkGfm from 'remark-gfm';

import css from '#/ReasoningMarkdown.module.css';

export interface ReasoningMarkdownProps {
    children: string;
    className?: string;
    /** Keep the viewport pinned to the newest text as the source grows. */
    follow?: boolean;
}

const REMARK_PLUGINS = [remarkGfm];
const NEAR_BOTTOM_PX = 32;

function sanitizeUrl(url: string): string {
    try {
        switch (new URL(url).protocol) {
            case 'http:':
            case 'https:':
            case 'mailto:':
                return url;
            default:
                return '';
        }
    } catch {
        return '';
    }
}

type MarkdownElement<Tag extends 'table' | 'a' | 'img'> = ComponentPropsWithoutRef<Tag> & ExtraProps;

function Table({ children, node: _node, ...props }: MarkdownElement<'table'>) {
    return (
        <div className={css.tableScroll}>
            <table {...props}>{children}</table>
        </div>
    );
}

function Anchor({ href, children, node: _node, ...props }: MarkdownElement<'a'>) {
    const safeHref = sanitizeUrl(href ?? '');
    if (safeHref === '') return children;
    return (
        <a href={safeHref} target="_blank" rel="noreferrer" {...props}>
            {children}
        </a>
    );
}

function Image({ alt }: MarkdownElement<'img'>) {
    return alt ? <span>{alt}</span> : null;
}

const COMPONENTS: Components = { table: Table, a: Anchor, img: Image };

/**
 * Compact markdown for assistant reasoning: one font size, secondary color,
 * block structure kept, no chrome. Overflows into a max-height scroller and
 * can follow the tail while the source is still growing.
 */
export const ReasoningMarkdown = memo(function ReasoningMarkdown({
    children,
    className,
    follow = false,
}: ReasoningMarkdownProps) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const pinRef = useRef(true);

    const handleScroll = useCallback(() => {
        const element = scrollRef.current;
        if (!element) return;
        pinRef.current = element.scrollHeight - element.scrollTop - element.clientHeight <= NEAR_BOTTOM_PX;
    }, []);

    useLayoutEffect(() => {
        const element = scrollRef.current;
        if (!element || !follow || !pinRef.current) return;
        element.scrollTop = element.scrollHeight;
    }, [children, follow]);

    if (!children) return null;

    return (
        <div ref={scrollRef} className={classNames(css.scroll, className)} onScroll={follow ? handleScroll : undefined}>
            <div className={css.markdown}>
                <ReactMarkdown remarkPlugins={REMARK_PLUGINS} urlTransform={sanitizeUrl} components={COMPONENTS}>
                    {children}
                </ReactMarkdown>
            </div>
        </div>
    );
});
