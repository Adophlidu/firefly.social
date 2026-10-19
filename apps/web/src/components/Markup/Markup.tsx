'use client';

import { detectEntities, type EntityKind, parseMarkdown } from '@dimensiondev/markup';
import { MarkupRenderer } from '@dimensiondev/ui/MarkupRenderer';
import { MarkupServicesProvider } from '@dimensiondev/ui/markupServices';
import { trimifyPost } from '@dimensiondev/utils/trimify';
import { memo, useMemo } from 'react';

import { makeFireflyMarkupServices, postMentionFacets } from '#/components/Markup/fireflyMarkupServices.js';
import { DisableItalicPlugin } from '#/components/Markup/plugins/DisableItalicPlugin.js';
import { MergeAdjacentTextPlugin } from '#/components/Markup/plugins/MergeAdjacentTextPlugin.js';
import { isChannelSupported } from '#/helpers/isChannelSupported.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export interface MarkupProps {
    children?: string | null;
    post?: Post;
    className?: string;
}

/** Posts opt into the full entity set — mentions, `$symbols`, hashtags, URLs, addresses, emails. */
const POST_ENTITIES: EntityKind[] = ['mention', 'cashtag', 'hashtag', 'url', 'address', 'tokenRef', 'email'];

/** Block markdown a post keeps. No `table` (posts never ran remark-gfm). */
const POST_ALLOW = [
    'paragraph',
    'heading',
    'list',
    'listItem',
    'blockquote',
    'code',
    'image',
    'thematicBreak',
] as const;

/** Italic is disabled in posts (`*x*` → literal `_x_`); adjacent text runs are merged for the entity pass. */
const REMARK_PLUGINS = [DisableItalicPlugin, MergeAdjacentTextPlugin];

/**
 * A social post body. CommonMark (no GFM) with hard breaks, rendered through the
 * shared {@link MarkupRenderer}; the entity pass adds mention / cashtag / hashtag
 * / channel / url / address / email chips, wired to apps/web behaviour by
 * {@link makeFireflyMarkupServices}. See GH #10320.
 */
export const Markup = memo<MarkupProps>(function Markup({ children, post, className }) {
    const document = useMemo(() => {
        const trimmed = children ? trimifyPost(children) : '';
        if (!trimmed) return null;
        const enabled = isChannelSupported(post?.source) ? [...POST_ENTITIES, 'channel' as const] : POST_ENTITIES;
        return detectEntities(parseMarkdown(trimmed, { gfm: false, hardBreaks: true, plugins: REMARK_PLUGINS }), {
            source: post?.source ?? null,
            enabled,
            facets: { mentions: postMentionFacets(post) },
        });
    }, [children, post]);

    const services = useMemo(() => makeFireflyMarkupServices({ post, source: post?.source }), [post]);

    if (!document) return null;

    return (
        <MarkupServicesProvider value={services}>
            <MarkupRenderer document={document} allow={POST_ALLOW} className={className} />
        </MarkupServicesProvider>
    );
});
