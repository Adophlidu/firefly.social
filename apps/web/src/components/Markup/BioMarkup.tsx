'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { detectEntities, type EntityKind, parseMarkdown } from '@dimensiondev/markup';
import { MarkupRenderer } from '@dimensiondev/ui/MarkupRenderer';
import { MarkupServicesProvider } from '@dimensiondev/ui/markupServices';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useMemo } from 'react';

import { makeFireflyMarkupServices, profileMentionFacets } from '#/components/Markup/fireflyMarkupServices.js';
import { PLAIN_MARKUP_SERVICES } from '#/components/Markup/plainMarkupServices.js';
import { isChannelSupported } from '#/helpers/isChannelSupported.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

/** A bio opts into mentions, bare URLs, hashtags and `$SYMBOL` tickers — no addresses. */
const BIO_ENTITIES: EntityKind[] = ['mention', 'url', 'hashtag', 'cashtag'];

interface BioMarkupProps {
    children?: string | null;
    className?: string;
    source?: SocialSource;
    profile?: Profile;
    /** Render links / entities as plain formatted text instead of interactive chips. */
    plainLinks?: boolean;
}

/**
 * A profile bio or channel description. Parsed as CommonMark (no GFM — bare URLs
 * are left for the entity pass, matching the old regex-linkify pipeline) but
 * rendered paragraphs-only: `allow: ['paragraph']` drops headings / lists /
 * quotes, while inline bold + italic + code are kept and a single newline
 * becomes a line break. The shared entity pass then adds mention / hashtag /
 * cashtag / channel / URL chips. See GH #10320.
 *
 * Mentions resolve against `profile.bioContext.mentions` — a matched handle
 * renders the ProfileTippy chip, an unmatched one falls back to an API lookup.
 */
export const BioMarkup = memo<BioMarkupProps>(function BioMarkup({ children, className, source, profile, plainLinks }) {
    const document = useMemo(() => {
        const trimmed = children?.trim();
        if (!trimmed) return null;
        const enabled = isChannelSupported(source) ? [...BIO_ENTITIES, 'channel' as const] : BIO_ENTITIES;
        return detectEntities(parseMarkdown(trimmed, { gfm: false, hardBreaks: true }), {
            source: source ?? null,
            enabled,
            facets: { mentions: profileMentionFacets(profile) },
        });
    }, [children, source, profile]);

    const services = useMemo(
        () => (plainLinks ? PLAIN_MARKUP_SERVICES : makeFireflyMarkupServices({ source })),
        [plainLinks, source],
    );

    if (!document) return null;

    return (
        <MarkupServicesProvider value={services}>
            {/* overflow-wrap: anywhere lets an unbroken contract address or hash wrap instead of
                pushing the page sideways on phones (#11829 DT4). */}
            <MarkupRenderer
                document={document}
                allow={['paragraph']}
                className={cn('[overflow-wrap:anywhere]', className)}
            />
        </MarkupServicesProvider>
    );
});
