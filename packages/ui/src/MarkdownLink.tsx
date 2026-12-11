'use client';

import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { cn } from '@dimensiondev/utils/cn';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import type { TippyProps } from '@tippyjs/react';
import { type ComponentPropsWithoutRef, memo, type MouseEvent, type ReactNode, useEffect, useRef } from 'react';

import { LazyTippy } from '#/LazyTippy.js';
import { handleMarkdownFragmentClick } from '#/markdownFragmentScroll.js';
import css from '#/MarkdownLink.module.css';
import { chipFaviconCandidates, type MarkdownLinkView, markdownLinkView } from '#/markdownLinkView.js';

const IS_MOBILE_DEVICE = getMobileDevice() !== 'unknown';

export interface MarkdownLinkProps extends Omit<ComponentPropsWithoutRef<'a'>, 'href' | 'title'> {
    href: string;
    title?: string;
    children: ReactNode;
    label: string;
    /**
     * Precomputed chip/preview. `undefined` derives from href + label locally;
     * `null` keeps a plain text link (mailto / rejected destinations).
     */
    view?: MarkdownLinkView | null;
}

const ChipFavicon = memo(function ChipFavicon({
    pageUrl,
    hostname,
    className,
}: {
    pageUrl?: string;
    hostname: string;
    className?: string;
}) {
    const candidates = chipFaviconCandidates(pageUrl || hostname);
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

export const MarkdownLink = memo(function MarkdownLink({
    href,
    title,
    children,
    label,
    className,
    view: viewProp,
    onClick,
    ...props
}: MarkdownLinkProps) {
    const preview = viewProp === undefined ? markdownLinkView(href, label, title) : viewProp;
    const external = href.startsWith('http:') || href.startsWith('https:');
    const ariaLabel = preview?.cite
        ? preview.previewHost
            ? `${preview.previewTitle} (${preview.previewHost})`
            : preview.previewTitle
        : undefined;
    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        handleMarkdownFragmentClick(event, href);
    };
    const citeWithHost = Boolean(preview?.cite && preview.hostname);
    const anchor = (
        <a
            {...props}
            className={cn(preview?.cite ? css.cite : css.link, className)}
            href={href}
            onClick={handleClick}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            {...(ariaLabel ? { 'aria-label': ariaLabel } : {})}
        >
            {citeWithHost ? (
                <>
                    <ChipFavicon pageUrl={preview?.faviconUrl || href} hostname={preview!.hostname} />
                    <span className={css.citeLabel}>{preview!.chipLabel}</span>
                    {preview!.extraCount && preview!.extraCount > 0 ? (
                        <span className={css.citeExtra} aria-hidden>
                            +{preview!.extraCount}
                        </span>
                    ) : null}
                </>
            ) : preview?.cite ? (
                preview.chipLabel
            ) : (
                children
            )}
        </a>
    );

    if (!preview || IS_MOBILE_DEVICE) return anchor;

    return (
        <LazyTippy
            placement="top"
            duration={0}
            delay={[120, 0]}
            arrow={false}
            appendTo={() => document.body}
            popperOptions={{ strategy: 'fixed' }}
            maxWidth={320}
            onShow={hideOnScroll}
            content={
                <span className={css.preview}>
                    <span className={css.previewTitle}>{preview.previewTitle}</span>
                    {preview.previewDescription ? (
                        <span className={css.previewDescription}>{preview.previewDescription}</span>
                    ) : null}
                    {preview.previewHost && preview.previewHost !== preview.previewTitle ? (
                        <span className={css.previewHost}>{preview.previewHost}</span>
                    ) : null}
                </span>
            }
            trigger="mouseenter"
            className={css.previewBox}
        >
            {anchor}
        </LazyTippy>
    );
});
