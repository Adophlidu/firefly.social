'use client';

import { lazy, memo, Suspense, useMemo } from 'react';

import { RenderClientToolContext } from '#/ClientToolCard.js';
import { stripFireflyUiComments } from '#/fireflyUi.js';
import { Markdown, type MarkdownProps } from '#/Markdown.js';
import { OpenUiFollowupContext } from '#/openui/followupContext.js';
import { type OpenUiSegment, splitOpenUiBlocks } from '#/openui/splitOpenUiBlocks.js';
import { rewriteSearchCitations } from '#/searchCitations.js';

// The OpenUI runtime is only needed by a reply that carries a program, so it
// stays out of the bundle every chat user loads.
const OpenUiBlock = lazy(() => import('#/openui/OpenUiBlock.js').then((module) => ({ default: module.OpenUiBlock })));

const EMPTY_PROGRAMS: readonly string[] = [];

/** For each segment, the programs before it. Reuses arrays so a settled block does not re-render per chunk. */
function precedingPrograms(segments: readonly OpenUiSegment[]): ReadonlyArray<readonly string[]> {
    let earlier = EMPTY_PROGRAMS;
    return segments.map((segment) => {
        const before = earlier;
        if (segment.type === 'openui') earlier = [...earlier, segment.program];
        return before;
    });
}

export interface OpenUiReplyProps extends MarkdownProps {
    /** False leaves the reply to OpenUI: no Firefly cards in blocks and no `firefly-ui` cards in the prose. */
    fireflyCards?: boolean;
    /** Sends an ActionChips label as the next user message. Without it the chips are not drawn. */
    onSendFollowup?: (text: string) => void;
}

/**
 * A reply written in the OpenUI response format: markdown prose with OpenUI
 * programs between the paragraphs. Prose goes through the same `Markdown` as
 * the markdown format; each program gets its own renderer.
 */
export const OpenUiReply = memo(function OpenUiReply({
    children,
    streaming = false,
    citationTurns,
    fireflyCards = true,
    onSendFollowup,
    ...markdownProps
}: OpenUiReplyProps) {
    // Cite tokens are numbered in order of first appearance. The prose is split
    // into several documents below, so number them here, across the whole
    // reply, and list the sources once at the end.
    const { text, citations } = useMemo(
        () => rewriteSearchCitations(fireflyCards ? children : stripFireflyUiComments(children), citationTurns ?? []),
        [children, citationTurns, fireflyCards],
    );
    const segments = useMemo(() => splitOpenUiBlocks(text, streaming), [text, streaming]);
    const before = useMemo(() => precedingPrograms(segments), [segments]);
    const last = segments.length - 1;

    return (
        <OpenUiFollowupContext.Provider value={onSendFollowup}>
            {segments.map((segment, index) =>
                segment.type === 'openui' ? (
                    // A card inside a block honours the same host overrides as one in a markdown reply.
                    <RenderClientToolContext.Provider key={segment.key} value={markdownProps.renderClientTool}>
                        <Suspense
                            fallback={<div className="bg-line/40 my-4 h-8 w-full max-w-md animate-pulse rounded" />}
                        >
                            <OpenUiBlock
                                program={segment.program}
                                streaming={streaming ? !segment.closed : false}
                                precedingPrograms={before[index] ?? EMPTY_PROGRAMS}
                                cards={fireflyCards}
                            />
                        </Suspense>
                    </RenderClientToolContext.Provider>
                ) : (
                    // Only the last segment can still grow; the ones before it are settled.
                    <Markdown key={segment.key} {...markdownProps} streaming={streaming ? index === last : false}>
                        {segment.text}
                    </Markdown>
                ),
            )}
            {citations.length > 0 ? (
                <Markdown {...markdownProps} sources={citations}>
                    {''}
                </Markdown>
            ) : null}
        </OpenUiFollowupContext.Provider>
    );
});
