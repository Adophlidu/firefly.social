'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { trimifyPost } from '@dimensiondev/utils/trimify';
import { type ComponentPropsWithoutRef, memo, type MouseEvent, useRef } from 'react';
import ReactMarkdown, { type ExtraProps, type Options } from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import linkifyRegex from 'remark-linkify-regex';
import stripMarkdown from 'strip-markdown';

import { remarkCjkFriendlyStrong } from '#/cjkFriendlyStrong.js';
import { Code } from '#/Code.js';
import { isBlankMarkupChildren, isStandaloneStrongChildren } from '#/markup/articleParagraph.js';
import { BIO_TWITTER_PROFILE_REGEX, EMAIL_REGEX, URL_REGEX } from '#/markup/regexp.js';
import { unescapeEscapedMarkdownStrong } from '#/markup/unescapeEscapedMarkdownStrong.js';

type Pluggable = NonNullable<Options['remarkPlugins']>[number];

const PLUGINS: Pluggable[] = [
    remarkCjkFriendlyStrong,
    [
        stripMarkdown,
        { keep: ['blockquote', 'emphasis', 'heading', 'image', 'inlineCode', 'link', 'list', 'listItem', 'strong'] },
    ],
    remarkBreaks,
    linkifyRegex(EMAIL_REGEX),
    linkifyRegex(BIO_TWITTER_PROFILE_REGEX),
    linkifyRegex(URL_REGEX),
];

function ArticleParagraph({ children, node: _node, ...props }: ComponentPropsWithoutRef<'p'> & ExtraProps) {
    if (isBlankMarkupChildren(children)) return null;
    if (isStandaloneStrongChildren(children)) {
        return <h2 {...props}>{children}</h2>;
    }
    return <p {...props}>{children}</p>;
}

function DefaultArticleLink({
    href,
    title,
    children,
    node: _node,
    ...rest
}: ComponentPropsWithoutRef<'a'> & ExtraProps) {
    // Linkify plugins always set an href; a title with no href renders as plain text.
    if (!href) return children;
    return (
        <a
            {...rest}
            href={href}
            title={title}
            className={classNames('text-highlight hover:underline', rest.className)}
            target="_blank"
            rel="noreferrer noopener"
        >
            {children}
        </a>
    );
}

export interface ArticleMarkupImageActivation {
    /** Index of the clicked image within `images`. */
    index: number;
    /** Every inline image src collected so far, in document order. */
    images: string[];
}

export interface ArticleMarkupProps extends Omit<Options, 'children'> {
    children: Options['children'] | null;
    /** Drop inline images entirely (used by the clamped Twitter-article preview). */
    disableImage?: boolean;
    /** Fired when an inline image is activated; apps/web opens the media previewer here. */
    onImageClick?: (activation: ArticleMarkupImageActivation, event: MouseEvent<HTMLImageElement>) => void;
    /** Extra attributes merged onto every rendered `<img>`. */
    imageProps?: ComponentPropsWithoutRef<'img'>;
}

/**
 * Markdown body for a long-form article (Mirror, Paragraph, Limo, Matters, X articles).
 * Strips everything except a safe block subset, promotes a standalone-bold paragraph to
 * an h2, drops blank paragraphs, linkifies emails / `*.twitter` handles / URLs, and
 * highlights fenced code.
 *
 * Links and images render as plain elements by default. apps/web overrides `a` (its
 * MarkupLink + confirm-leaving Link) and `img` (ImageAsset) via `components`; see the
 * `renderLink` tech-debt note in apps/web/src/components/Markup/ArticleMarkup.tsx.
 *
 * @deprecated Superseded by `@dimensiondev/markup` + `@dimensiondev/ui/MarkupRenderer`
 * (apps/web/src/components/Markup/ArticleMarkup.tsx). Kept only for the apps/ui
 * catalog demo; remove once every surface has migrated (#10320).
 */
export const ArticleMarkup = memo<ArticleMarkupProps>(function ArticleMarkup({
    children,
    disableImage,
    onImageClick,
    imageProps,
    ...rest
}) {
    const images = useRef<string[]>([]);
    if (!children) return null;

    return (
        <ReactMarkdown
            {...rest}
            remarkPlugins={PLUGINS}
            components={{
                a: DefaultArticleLink,
                code: Code,
                p: ArticleParagraph,
                // eslint-disable-next-line react/no-unstable-nested-components
                img: ({ node: _node, ...props }) => {
                    if (!props.src || disableImage) return null;
                    const src = props.src as string; // FIXME: blob URL issue
                    images.current = images.current.includes(src) ? images.current : [...images.current, src];
                    const index = images.current.findIndex((uri) => uri === src);
                    return (
                        // Remote markdown images are not on Next's allowlist.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            {...props}
                            src={src}
                            alt={props.alt ?? ''}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className={classNames('cursor-pointer', props.className)}
                            onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                onImageClick?.({ index: Math.max(index, 0), images: images.current }, event);
                            }}
                            {...imageProps}
                            style={{ width: 'auto', height: 'auto', maxWidth: '100%', ...imageProps?.style }}
                        />
                    );
                },
                ...rest.components,
            }}
        >
            {trimifyPost(unescapeEscapedMarkdownStrong(children))}
        </ReactMarkdown>
    );
});
