'use client';

import { cn } from '@dimensiondev/utils/cn';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import type { TippyProps } from '@tippyjs/react';
import { type ComponentPropsWithoutRef, memo, type MouseEvent, type ReactNode } from 'react';

import { LazyTippy } from '#/LazyTippy.js';
import { handleMarkdownFragmentClick } from '#/markdownFragmentScroll.js';
import css from '#/MarkdownLink.module.css';
import { type MarkdownLinkView, markdownLinkView } from '#/markdownLinkView.js';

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
    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        handleMarkdownFragmentClick(event, href);
    };
    const anchor = (
        <a
            {...props}
            className={cn(css.link, className)}
            href={href}
            onClick={handleClick}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
            {children}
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
