'use client';

import { detectEntities, type EntityKind, parsePlaintext } from '@dimensiondev/markup';
import { MarkupRenderer } from '@dimensiondev/ui/MarkupRenderer';
import { MarkupServicesProvider } from '@dimensiondev/ui/markupServices';
import { memo, useMemo } from 'react';

import { makeFireflyMarkupServices, postMentionFacets } from '#/components/Markup/fireflyMarkupServices.js';
import { PLAIN_MARKUP_SERVICES } from '#/components/Markup/plainMarkupServices.js';
import { isChannelSupported } from '#/helpers/isChannelSupported.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const BASE_ENTITIES: EntityKind[] = ['mention', 'url', 'hashtag'];

interface NakedMarkupProps {
    children?: string | null;
    post?: Post;
    className?: string;
    /** Render links as plain formatted text instead of chips (compact reply preview). */
    plainLinks?: boolean;
}

/**
 * A post body with only mention / hashtag / channel / URL entities as chips —
 * every other markdown construct flattens to plain text. Used for quote and
 * reply previews.
 */
export const NakedMarkup = memo<NakedMarkupProps>(function NakedMarkup({ children, post, className, plainLinks }) {
    const document = useMemo(() => {
        if (!children) return null;
        const enabled = isChannelSupported(post?.source) ? [...BASE_ENTITIES, 'channel' as const] : BASE_ENTITIES;
        return detectEntities(parsePlaintext(children), {
            source: post?.source ?? null,
            enabled,
            facets: { mentions: postMentionFacets(post) },
        });
    }, [children, post]);

    const services = useMemo(
        () => (plainLinks ? PLAIN_MARKUP_SERVICES : makeFireflyMarkupServices({ post })),
        [plainLinks, post],
    );

    if (!document) return null;

    return (
        <MarkupServicesProvider value={services}>
            <MarkupRenderer document={document} plain allow={['paragraph']} className={className} />
        </MarkupServicesProvider>
    );
});
