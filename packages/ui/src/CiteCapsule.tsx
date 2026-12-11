'use client';

import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { cn } from '@dimensiondev/utils/cn';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import type { TippyProps } from '@tippyjs/react';
import { type ComponentPropsWithoutRef, memo, useEffect, useMemo, useRef } from 'react';
import type { ExtraProps } from 'react-markdown';

import { type CiteSource, citeSource } from '#/citations.js';
import { LazyTippy } from '#/LazyTippy.js';
import css from '#/MarkdownLink.module.css';
import { chipFaviconCandidates } from '#/markdownLinkView.js';

const IS_MOBILE_DEVICE = getMobileDevice() !== 'unknown';

const ChipFavicon = memo(function ChipFavicon({ pageUrl, className }: { pageUrl: string; className?: string }) {
    const candidates = chipFaviconCandidates(pageUrl);
    const { src: currentSrc, failed, loading, onError, onLoad } = useResourceFallback(candidates);
    const imageRef = useRef<HTMLImageElement>(null);
    const onErrorRef = useRef(onError);
    const onLoadRef = useRef(onLoad);
    onErrorRef.current = onError;
    onLoadRef.current = onLoad;

    // Cached / SSR-decoded images can finish before React attaches onLoad/onError.
    useEffect(() => {
        const image = imageRef.current;
        if (!image || !currentSrc) return;
        if (!image.complete) return;
        if (image.naturalHeight > 0) onLoadRef.current();
        else onErrorRef.current();
    }, [currentSrc]);

    if (failed || !currentSrc) return null;

    return (
        // Google's favicon host is not on Next's image allowlist.
        // eslint-disable-next-line @next/next/no-img-element
        <img
            ref={imageRef}
            className={cn(css.favicon, className)}
            src={currentSrc}
            alt=""
            draggable={false}
            hidden={loading}
            decoding="async"
            referrerPolicy="no-referrer"
            aria-hidden
            onError={onError}
            onLoad={onLoad}
        />
    );
});

const hideOnScroll: NonNullable<TippyProps['onShow']> = (instance) => {
    const hide = () => instance.hide();
    document.addEventListener('scroll', hide, true);
    instance.setProps({
        onHidden: () => document.removeEventListener('scroll', hide, true),
    });
};

interface HastNode {
    type: string;
    tagName?: string;
    value?: string;
    properties?: Record<string, unknown>;
    children?: HastNode[];
}

function hastText(node: HastNode): string {
    if (node.type === 'text') return node.value ?? '';
    return (node.children ?? []).map(hastText).join('');
}

/** The sources of a `<cite>` group built by `remarkCitations`, in order, deduplicated. */
function citeSourcesOf(node: HastNode | undefined): CiteSource[] {
    const sources: CiteSource[] = [];
    for (const child of node?.children ?? []) {
        if (child.type !== 'element' || child.tagName !== 'a') continue;
        const href = child.properties?.href;
        const title = child.properties?.title;
        if (typeof href !== 'string') continue;
        const source = citeSource(href, typeof title === 'string' ? title : '', hastText(child));
        if (source && !sources.some((item) => item.url === source.url)) sources.push(source);
    }
    return sources;
}

const SourceList = memo(function SourceList({ sources }: { sources: readonly CiteSource[] }) {
    return (
        <span className={css.citeList}>
            {sources.map((source) => (
                <a
                    key={source.url}
                    className={css.citeItem}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <span className={css.previewTitle}>{source.title}</span>
                    <span className={css.citeItemHost}>
                        <ChipFavicon pageUrl={source.url} />
                        {source.hostname}
                    </span>
                </a>
            ))}
        </span>
    );
});

/**
 * The paragraph-end source capsule: favicon, hostname of the first source and
 * `+N` for the rest. Clicking opens the first source; hovering lists all of
 * them with their titles, each one clickable.
 */
export const CiteCapsule = memo(function CiteCapsule({
    node,
    children: _children,
    className,
}: ComponentPropsWithoutRef<'cite'> & ExtraProps) {
    const sources = useMemo(() => citeSourcesOf(node as HastNode | undefined), [node]);
    const first = sources[0];
    if (!first) return null;
    const extra = sources.length - 1;

    const anchor = (
        <a
            className={cn(css.cite, className)}
            href={first.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={sources.map((source) => `${source.title} (${source.hostname})`).join(', ')}
            data-cite=""
        >
            <ChipFavicon pageUrl={first.url} />
            <span className={css.citeLabel}>{first.hostname}</span>
            {extra > 0 ? (
                <span className={css.citeExtra} aria-hidden>
                    +{extra}
                </span>
            ) : null}
        </a>
    );

    if (IS_MOBILE_DEVICE) return anchor;

    return (
        <LazyTippy
            placement="top"
            duration={0}
            delay={[120, 80]}
            arrow={false}
            interactive
            appendTo={() => document.body}
            popperOptions={{ strategy: 'fixed' }}
            maxWidth={320}
            onShow={hideOnScroll}
            content={<SourceList sources={sources} />}
            trigger="mouseenter focus"
            className={css.previewBox}
        >
            {anchor}
        </LazyTippy>
    );
});
