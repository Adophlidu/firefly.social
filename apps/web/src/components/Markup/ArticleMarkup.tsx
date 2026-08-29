'use client';

import { AttachmentType, Source } from '@dimensiondev/enums';
import { remarkCjkFriendlyStrong } from '@dimensiondev/ui/cjkFriendlyStrong';
import { Code } from '@dimensiondev/ui/Code';
import { classNames } from '@dimensiondev/utils/classNames';
import { trimifyPost } from '@dimensiondev/utils/trimify';
import { type ComponentPropsWithoutRef, memo, useRef } from 'react';
import ReactMarkdown, { type ExtraProps, type Options as ReactMarkdownOptions } from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import linkifyRegex from 'remark-linkify-regex';
import stripMarkdown from 'strip-markdown';

import { Link } from '#/components/Link.js';
import { MarkupLink } from '#/components/Markup/MarkupLink/index.js';
import type { MarkupLinkProps } from '#/components/Markup/MarkupLink/type.js';
import { ImageAsset, type ImageAssetProps } from '#/components/Posts/ImageAsset.js';
import { BIO_TWITTER_PROFILE_REGEX, EMAIL_REGEX, URL_REGEX } from '#/constants/regexp.js';
import { openPreviewMediaModal } from '#/controllers/openPreviewMediaModal.js';
import { isBlankMarkupChildren, isStandaloneStrongChildren } from '#/helpers/articleMarkupParagraph.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { unescapeEscapedMarkdownStrong } from '#/helpers/unescapeEscapedMarkdownStrong.js';
import type { Pluggable } from '#/types/utility.js';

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

function ArticleLink({
    href,
    title,
    children,
    node: _node,
    ...rest
}: ComponentPropsWithoutRef<'a'> & ExtraProps & Partial<MarkupLinkProps>) {
    if (href) {
        return (
            <Link
                href={href}
                title={title}
                className="text-highlight hover:underline"
                target="_blank"
                rel="noreferrer noopener"
                onClick={stopPropagation}
            >
                {children}
            </Link>
        );
    }
    return <MarkupLink title={title} {...rest} />;
}

interface ArticleMarkupProps extends Omit<ReactMarkdownOptions, 'children'> {
    children: ReactMarkdownOptions['children'] | null;
    disableImage?: boolean;
    imageProps?: Partial<ImageAssetProps>;
    linkProps?: Partial<MarkupLinkProps>;
}

export const ArticleMarkup = memo<ArticleMarkupProps>(function ArticleMarkup({
    children,
    disableImage,
    imageProps,
    linkProps,
    ...rest
}) {
    const images = useRef<string[]>([]);
    if (!children) return null;

    return (
        <ReactMarkdown
            {...rest}
            remarkPlugins={PLUGINS}
            components={{
                // eslint-disable-next-line react/no-unstable-nested-components
                a: (props) => <ArticleLink {...props} {...linkProps} />,
                code: Code,
                p: ArticleParagraph,
                // eslint-disable-next-line react/no-unstable-nested-components
                img: (props) => {
                    if (!props.src || disableImage) return null;
                    const src = props.src as string; // FIXME: blob URL issue
                    images.current = !images.current.includes(src) ? [...images.current, src] : images.current;
                    const index = images.current.findIndex((uri) => uri === src);
                    return (
                        <ImageAsset
                            className={classNames('cursor-pointer', props.className)}
                            src={src}
                            alt={src}
                            width={1000}
                            height={1000}
                            onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();
                                if (!src) return;
                                openPreviewMediaModal({
                                    index: Math.max(index, 0),
                                    medias: images.current.map((uri) => ({ type: AttachmentType.Image, uri })),
                                    source: Source.Article,
                                });
                            }}
                            {...imageProps}
                            style={{
                                width: 'auto',
                                height: 'auto',
                                maxWidth: '100%',
                                ...imageProps?.style,
                            }}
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
