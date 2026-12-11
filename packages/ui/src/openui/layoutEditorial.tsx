'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { type ReactNode, useState } from 'react';
import { z } from 'zod/v4';

import { sourceTarget } from '#/openui/layoutInteractive.js';
import { defineComponent } from '#/openui/reactLang.js';
import { TONE, toneClass } from '#/openui/tone.js';

/**
 * Quote, TagGroup and the drawing of Carousel (registered in `library.tsx`,
 * which owns the children unions). Same rules as `library.tsx`: arguments are
 * positional, append props at the end, and check every value again because it
 * can arrive half-streamed.
 */

export const MAX_QUOTE_LENGTH = 400;
export const MAX_TAGS = 20;
export const DEFAULT_VISIBLE_TAGS = 6;
export const MAX_CAROUSEL_ITEMS = 8;

/** The quoted text, trimmed and cut at 400 characters, or empty. */
export function quoteText(text: unknown): string {
    if (typeof text !== 'string') return '';
    const trimmed = text.trim();
    return trimmed.length > MAX_QUOTE_LENGTH ? `${trimmed.slice(0, MAX_QUOTE_LENGTH).trimEnd()}…` : trimmed;
}

export const Quote = defineComponent({
    name: 'Quote',
    description:
        'A sentence or two quoted word for word from a tool result: the key line of a research note, an announcement or a representative post. `source` is who said or published it, `time` when, as written in the result (such as "Dec 10, 2026"), and `url` its https link. Up to 400 characters. Use it for the words themselves; use Text for your own summary and Callout for a warning.',
    props: z.object({
        text: z.string(),
        source: z.string().optional(),
        time: z.string().optional(),
        url: z.string().optional(),
    }),
    component: ({ props }) => <OpenUiQuote text={props.text} source={props.source} time={props.time} url={props.url} />,
});

function OpenUiQuote({ text, source, time, url }: { text: unknown; source: unknown; time: unknown; url: unknown }) {
    const body = quoteText(text);
    if (!body) return null;
    const target = sourceTarget(url);
    const by = typeof source === 'string' && source.trim() ? source.trim() : undefined;
    const when = typeof time === 'string' && time.trim() ? time.trim() : undefined;
    const name = by ?? target?.hostname;

    return (
        <figure className="border-line m-0 flex w-full min-w-0 flex-col gap-1.5 border-s-2 ps-3">
            <blockquote className="text-main m-0 whitespace-pre-line break-words text-sm leading-6">{body}</blockquote>
            {name || when ? (
                <figcaption className="text-second flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-xs leading-4">
                    {name ? (
                        target ? (
                            <a
                                href={target.href}
                                target="_blank"
                                rel="noopener noreferrer nofollow"
                                title={target.href}
                                className="text-main min-w-0 truncate font-medium hover:underline"
                            >
                                {name}
                            </a>
                        ) : (
                            <cite className="text-main min-w-0 truncate font-medium not-italic">{name}</cite>
                        )
                    ) : null}
                    {name && when ? <span aria-hidden>·</span> : null}
                    {when ? <span className="shrink-0">{when}</span> : null}
                </figcaption>
            ) : null}
        </figure>
    );
}

interface Tag {
    label: string;
    tone?: string;
}

/** Labelled tags, trimmed, without repeats, at most twenty. */
export function tagGroupTags(tags: unknown): Tag[] {
    if (!Array.isArray(tags)) return [];
    const seen = new Set<string>();
    const result: Tag[] = [];
    for (const tag of tags as Array<Partial<Tag> | null>) {
        const label = typeof tag?.label === 'string' ? tag.label.trim() : '';
        if (!label || seen.has(label)) continue;
        seen.add(label);
        result.push(typeof tag?.tone === 'string' ? { label, tone: tag.tone } : { label });
    }
    return result.slice(0, MAX_TAGS);
}

/** How many tags show before the "+N" button: `max` when it is a whole number from 1, else six. */
export function visibleTagCount(max: unknown): number {
    return typeof max === 'number' && Number.isInteger(max) && max >= 1 ? max : DEFAULT_VISIBLE_TAGS;
}

export const TagGroup = defineComponent({
    name: 'TagGroup',
    description:
        'A wrapping row of short tags: the categories of a project, the risk flags of a contract, related concepts or narratives. Up to 20 tags of one to three words each; `tone` tints one the way Badge does: success is good, danger is bad, warning needs care. `max` is how many show before a "+N" button that reveals the rest, 6 when left out. Use Badge for a single verdict.',
    props: z.object({
        tags: z.array(
            z.object({
                label: z.string(),
                tone: TONE.optional(),
            }),
        ),
        max: z.number().optional(),
    }),
    component: ({ props }) => <OpenUiTagGroup tags={props.tags} max={props.max} />,
});

function OpenUiTagGroup({ tags: rawTags, max }: { tags: unknown; max: unknown }) {
    const { t } = useLingui();
    const [expanded, setExpanded] = useState(false);
    const tags = tagGroupTags(rawTags);
    if (!tags.length) return null;
    const limit = visibleTagCount(max);
    // Folding away a single tag saves nothing: the button would take its place.
    const folded = !expanded && tags.length > limit + 1;
    const shown = folded ? tags.slice(0, limit) : tags;
    const hidden = tags.length - shown.length;

    return (
        <ul aria-label={t`Tags`} className="m-0 flex w-full min-w-0 list-none flex-wrap gap-1.5 p-0">
            {shown.map((tag) => (
                <li key={tag.label} className="min-w-0 max-w-full">
                    <span
                        className={cn(
                            'inline-flex max-w-full items-center truncate rounded-full px-2.5 text-xs font-semibold leading-6',
                            toneClass(tag.tone, 'soft'),
                        )}
                        title={tag.label}
                    >
                        {tag.label}
                    </span>
                </li>
            ))}
            {folded ? (
                <li>
                    <button
                        type="button"
                        onClick={() => setExpanded(true)}
                        aria-label={t`Show all ${tags.length} tags`}
                        className="border-line text-second hover:text-main inline-flex items-center rounded-full border px-2.5 text-xs font-semibold leading-[22px] transition"
                    >
                        {`+${hidden}`}
                    </button>
                </li>
            ) : null}
        </ul>
    );
}

interface ElementLike {
    readonly type?: unknown;
    readonly typeName?: unknown;
}

/** The Card nodes of a Carousel, at most eight, skipping anything else a program put there. */
export function carouselCards(children: unknown): unknown[] {
    if (!Array.isArray(children)) return [];
    return children
        .filter((child: ElementLike | null) => child?.type === 'element' && child.typeName === 'Card')
        .slice(0, MAX_CAROUSEL_ITEMS);
}

export function OpenUiCarousel({
    cards,
    renderCard,
}: {
    cards: readonly unknown[];
    renderCard: (card: unknown) => ReactNode;
}) {
    const { t } = useLingui();
    if (!cards.length) return null;

    return (
        // Focusable so a keyboard can scroll it; the next card peeks in to show there is more.
        <div
            role="region"
            aria-label={t`${cards.length} cards, scroll sideways`}
            tabIndex={0}
            className="focus-visible:outline-main flex w-full min-w-0 snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain rounded-2xl pb-1 focus-visible:outline focus-visible:outline-2"
        >
            {cards.map((card, index) => (
                <div key={index} className="flex w-[78%] max-w-72 shrink-0 snap-start">
                    {renderCard(card)}
                </div>
            ))}
        </div>
    );
}
