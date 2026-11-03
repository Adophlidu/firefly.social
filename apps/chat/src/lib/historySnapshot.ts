import type { MessageFeedback } from '@dimensiondev/ui/MessageActions';
import type { MessageStreamEvent } from 'eve/client';

import type { ChatSessionHistory, ChatSessionRow } from '#/lib/api.js';
import { compactDeltas } from '#/lib/compactDeltas.js';

export interface HistorySnapshotInput {
    readonly sessionId: string;
    /** The freshest `/history` this chat mounted with, if any. A brand-new chat has none. */
    readonly base: ChatSessionHistory | null;
    readonly events: readonly MessageStreamEvent[];
    readonly streamIndex: number;
    /** Turns a regenerate replaced in this mount; `/history` drops them too. */
    readonly supersededTurnIds: ReadonlySet<string>;
    readonly feedback: Readonly<Record<string, MessageFeedback>>;
    readonly isArchived: boolean;
    readonly isBookmarked: boolean;
    readonly modelId: string | null;
    readonly now: string;
}

function turnIdOf(event: MessageStreamEvent): string | undefined {
    const turnId = (event as { data?: { turnId?: unknown } }).data?.turnId;
    return typeof turnId === 'string' ? turnId : undefined;
}

/**
 * What `/history?compact=1` would answer right now, built from the live
 * stream, so a reopen paints the latest turn from the cache.
 */
export function buildHistorySnapshot(input: HistorySnapshotInput): ChatSessionHistory {
    const visible = input.supersededTurnIds.size
        ? input.events.filter((event) => {
              const turnId = turnIdOf(event);
              return turnId === undefined || !input.supersededTurnIds.has(turnId);
          })
        : input.events;

    const session: ChatSessionRow = {
        ...(input.base?.session ?? {
            sessionId: input.sessionId,
            channel: null,
            title: null,
            isPinned: false,
            pinnedAt: null,
            archivedAt: null,
            bookmarkedAt: null,
            createdAt: input.now,
            modelId: input.modelId,
        }),
        isArchived: input.isArchived,
        isBookmarked: input.isBookmarked,
        updatedAt: input.now,
    };

    return {
        session,
        events: compactDeltas(visible),
        streamIndex: input.streamIndex,
        feedback: input.feedback,
        ...(input.base?.feedbackComments ? { feedbackComments: input.base.feedbackComments } : {}),
    };
}
