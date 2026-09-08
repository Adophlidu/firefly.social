'use client';

import { AttachmentType, Source } from '@dimensiondev/enums';
import {
    type BlockType,
    detectEntities,
    type EntityKind,
    parseMarkdown,
    unescapeEscapedMarkdownStrong,
} from '@dimensiondev/markup';
import { remarkCjkFriendlyStrong } from '@dimensiondev/ui/cjkFriendlyStrong';
import { MarkupRenderer } from '@dimensiondev/ui/MarkupRenderer';
import {
    type MarkupLinkComponentProps,
    type MarkupServices,
    MarkupServicesProvider,
} from '@dimensiondev/ui/markupServices';
import { classNames } from '@dimensiondev/utils/classNames';
import { trimifyPost } from '@dimensiondev/utils/trimify';
import { memo, useMemo } from 'react';

import { Link } from '#/components/Link.js';
import { openPreviewMediaModal } from '#/controllers/openPreviewMediaModal.js';
import { applyArticleParagraphRules } from '#/helpers/articleParagraphRules.js';
import { stopPropagation } from '#/helpers/stopEvent.js';

// Article bodies linkify emails / *.twitter handles / URLs only — no mentions,
// $symbols or #hashtags. Tables and fenced code are dropped (the old strip-markdown
// keep-list, now a MarkupRenderer `allow` filter).
const ENABLED: EntityKind[] = ['url', 'email'];
const ARTICLE_ALLOW: BlockType[] = ['paragraph', 'heading', 'blockquote', 'list', 'listItem', 'image'];
const REMARK_PLUGINS = [remarkCjkFriendlyStrong];

const preprocess = (source: string) => trimifyPost(unescapeEscapedMarkdownStrong(source));

function ArticleLink({ href, title, className, children }: MarkupLinkComponentProps) {
    return (
        <Link
            href={href}
            title={title ?? undefined}
            className={classNames('text-highlight hover:underline', className)}
            target="_blank"
            rel="noreferrer noopener"
            onClick={stopPropagation}
        >
            {children}
        </Link>
    );
}

const ARTICLE_SERVICES: MarkupServices = {
    LinkComponent: ArticleLink,
    onImageActivate: ({ index, images }) => {
        openPreviewMediaModal({
            index,
            medias: images.map((uri) => ({ type: AttachmentType.Image, uri })),
            source: Source.Article,
        });
    },
};

const IMAGE_DISABLED_SERVICES: MarkupServices = { ...ARTICLE_SERVICES, resolveImageSrc: () => undefined };

interface ArticleMarkupProps {
    children?: string | null;
    className?: string;
    /** Drop inline images entirely — the clamped Twitter-article preview. */
    disableImage?: boolean;
}

export const ArticleMarkup = memo<ArticleMarkupProps>(function ArticleMarkup({ children, className, disableImage }) {
    const document = useMemo(() => {
        if (!children) return null;
        const parsed = parseMarkdown(children, { hardBreaks: true, plugins: REMARK_PLUGINS, preprocess });
        return applyArticleParagraphRules(detectEntities(parsed, { enabled: ENABLED }));
    }, [children]);

    if (!document) return null;

    return (
        <MarkupServicesProvider value={disableImage ? IMAGE_DISABLED_SERVICES : ARTICLE_SERVICES}>
            <MarkupRenderer document={document} allow={ARTICLE_ALLOW} className={className} />
        </MarkupServicesProvider>
    );
});
