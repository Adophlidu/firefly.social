'use client';

import { AttachmentType, Source } from '@dimensiondev/enums';
import {
    ArticleMarkup as ArticleMarkupCore,
    type ArticleMarkupProps as ArticleMarkupCoreProps,
} from '@dimensiondev/ui/ArticleMarkup';
import { type ComponentPropsWithoutRef, memo } from 'react';
import type { ExtraProps } from 'react-markdown';

import { Link } from '#/components/Link.js';
import { MarkupLink } from '#/components/Markup/MarkupLink/index.js';
import type { MarkupLinkProps } from '#/components/Markup/MarkupLink/type.js';
import { openPreviewMediaModal } from '#/controllers/openPreviewMediaModal.js';
import { stopPropagation } from '#/helpers/stopEvent.js';

// TECH DEBT — option 2 (a trimmed link renderer inside @dimensiondev/ui):
// The core ships a plain-<a> link default; here we inject the full apps/web link
// system — Link's confirm-leaving guard plus MarkupLink's t.co / .eth / profile
// dispatch. Those branches each pull in a Firefly backend call or the
// singleton-modal registry (Layer 2), so they can't move into packages/ui as-is.
// Middle path: let the core resolve plain URLs to its own ExternalLink and expose
// one `renderSpecialLink` prop for the titles it can't handle (t.co, .eth). That
// drops ~90% of link renders from this injected path with no Layer-2 dep added to
// the package. Left out here to keep the extraction small.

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

interface ArticleMarkupProps extends Omit<ArticleMarkupCoreProps, 'onImageClick'> {
    linkProps?: Partial<MarkupLinkProps>;
}

export const ArticleMarkup = memo<ArticleMarkupProps>(function ArticleMarkup({ linkProps, components, ...rest }) {
    return (
        <ArticleMarkupCore
            {...rest}
            onImageClick={({ index, images }) => {
                openPreviewMediaModal({
                    index,
                    medias: images.map((uri) => ({ type: AttachmentType.Image, uri })),
                    source: Source.Article,
                });
            }}
            components={{
                // eslint-disable-next-line react/no-unstable-nested-components
                a: (props) => <ArticleLink {...props} {...linkProps} />,
                ...components,
            }}
        />
    );
});
