'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';
import TippyComponent, { type TippyProps } from '@tippyjs/react';
import {
    type ComponentPropsWithoutRef,
    type ForwardRefExoticComponent,
    memo,
    type MouseEvent,
    type ReactNode,
} from 'react';

import { handleMarkdownFragmentClick } from '#/markdownFragmentScroll.js';
import css from '#/MarkdownLink.module.css';
import { type MarkdownLinkView, markdownLinkView } from '#/markdownLinkView.js';

const Tippy = TippyComponent as unknown as ForwardRefExoticComponent<TippyProps>;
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
    const ariaLabel = preview?.chip
        ? preview.previewHost
            ? `${preview.previewTitle} (${preview.previewHost})`
            : preview.previewTitle
        : undefined;
    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        handleMarkdownFragmentClick(event, href);
    };
    const anchor = (
        <a
            {...props}
            className={classNames(preview?.cite ? css.cite : preview?.chip ? css.chip : css.link, className)}
            href={href}
            onClick={handleClick}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            {...(ariaLabel ? { 'aria-label': ariaLabel } : {})}
        >
            {preview?.chip ? preview.chipLabel : children}
        </a>
    );

    if (!preview || IS_MOBILE_DEVICE) return anchor;

    return (
        <Tippy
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
        </Tippy>
    );
});
