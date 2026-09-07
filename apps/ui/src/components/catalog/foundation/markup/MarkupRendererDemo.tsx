'use client';

import { Source } from '@dimensiondev/enums';
import {
    ALL_ENTITIES,
    type BlockType,
    DEFAULT_ENABLED,
    detectEntities,
    type EntityFacets,
    parseMarkdown,
    parsePlaintext,
} from '@dimensiondev/markup';
import { MarkupRenderer } from '@dimensiondev/ui/MarkupRenderer';
import { type MarkupServices, MarkupServicesProvider } from '@dimensiondev/ui/markupServices';
import { classNames } from '@dimensiondev/utils/classNames';
import { memo, type ReactNode, useMemo } from 'react';

import {
    ARTICLE_SAMPLE,
    POST_KNOWN_LINKS,
    POST_KNOWN_MENTIONS,
    POST_SAMPLE,
    SNAPSHOT_SAMPLE,
} from '#/components/catalog/foundation/markup/markupSamples.js';

const ARTICLE_KEEP_LIST: BlockType[] = [
    'paragraph',
    'heading',
    'list',
    'listItem',
    'blockquote',
    'image',
    'thematicBreak',
];

const POST_FACETS: EntityFacets = {
    mentions: POST_KNOWN_MENTIONS.map((m) => ({ ...m, source: Source.Farcaster as const })),
    links: POST_KNOWN_LINKS,
};

const Frame = memo(function Frame({ className, children }: { className: string; children: ReactNode }) {
    return <div className={classNames('w-full max-w-[560px] break-words text-medium', className)}>{children}</div>;
});

export const MarkupRendererSnapshotDemo = memo(function MarkupRendererSnapshotDemo() {
    const document = useMemo(() => detectEntities(parseMarkdown(SNAPSHOT_SAMPLE), { enabled: ALL_ENTITIES }), []);
    return (
        <Frame className="snapshot-markup">
            <MarkupRenderer document={document} />
        </Frame>
    );
});

export const MarkupRendererArticleDemo = memo(function MarkupRendererArticleDemo() {
    const document = useMemo(() => detectEntities(parseMarkdown(ARTICLE_SAMPLE), { enabled: DEFAULT_ENABLED }), []);
    return (
        <Frame className="markup">
            <MarkupRenderer document={document} allow={ARTICLE_KEEP_LIST} />
        </Frame>
    );
});

export const MarkupRendererPostDemo = memo(function MarkupRendererPostDemo() {
    const document = useMemo(
        () =>
            detectEntities(parsePlaintext(POST_SAMPLE), {
                source: Source.Farcaster,
                enabled: ALL_ENTITIES,
                facets: POST_FACETS,
            }),
        [],
    );
    return (
        <Frame className="markup">
            <MarkupRenderer document={document} />
        </Frame>
    );
});

// A stand-in for an app's MarkupServices — real chips with hover affordances.
const MOCK_SERVICES: MarkupServices = {
    LinkComponent: ({ href, children }) => (
        <a href={href} target="_blank" rel="noreferrer noopener" className="text-highlight hover:underline">
            {children}
        </a>
    ),
    renderMention: (mention) => (
        <span
            className="cursor-pointer rounded bg-lightBg px-1 font-medium text-highlight"
            title={`profile ${mention.profileId ?? '—'}`}
        >
            @{mention.handle}
        </span>
    ),
    renderCashtag: (cashtag) => <span className="font-medium text-highlight">${cashtag.symbol}</span>,
    renderHashtag: (hashtag) => <span className="text-highlight">#{hashtag.tag}</span>,
    renderChannel: (channel) => <span className="rounded bg-lightBg px-1 text-highlight">/{channel.id}</span>,
};

export const MarkupRendererServicesDemo = memo(function MarkupRendererServicesDemo() {
    const document = useMemo(
        () =>
            detectEntities(parsePlaintext(POST_SAMPLE), {
                source: Source.Farcaster,
                enabled: ALL_ENTITIES,
                facets: POST_FACETS,
            }),
        [],
    );
    return (
        <MarkupServicesProvider value={MOCK_SERVICES}>
            <Frame className="markup">
                <MarkupRenderer document={document} />
            </Frame>
        </MarkupServicesProvider>
    );
});
