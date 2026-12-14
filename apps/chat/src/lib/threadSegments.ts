import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { conversationOf, type SessionStreamEvent } from 'eve/client';

import type { ChatSessionHistory, ChatSessionRow } from '#/lib/api.js';
import { projectChatMessages } from '#/lib/chatMessages.js';
import { isClearCommandMessage } from '#/lib/clearCommand.js';
import { canHydrate } from '#/lib/sessionEvents.js';

/**
 * A conversation can span several eve sessions: one that stopped taking
 * messages is continued in a new one (`POST /api/sessions/:id/continue`), and
 * the thread shows them as one. Every session counts its turns from `turn_0`,
 * so the ids of a session that continues another carry its session id as a
 * tag. The first session's ids stay bare, so continuing a thread that is on
 * screen changes no id in it.
 */
export interface ThreadSegment {
    readonly sessionId: string;
    readonly tag: string | null;
    readonly events: readonly SessionStreamEvent[];
    /** With tagged ids. */
    readonly messages: readonly ChatMessage[];
}

const TAG_SEPARATOR = '@';

export function segmentTag(session: Pick<ChatSessionRow, 'sessionId' | 'continuedFrom'> | undefined): string | null {
    return session?.continuedFrom ? session.sessionId : null;
}

export function tagId(id: string, tag: string | null): string {
    return tag === null ? id : `${id}${TAG_SEPARATOR}${tag}`;
}

export function splitTaggedId(tagged: string): { id: string; tag: string | null } {
    const index = tagged.lastIndexOf(TAG_SEPARATOR);
    return index === -1
        ? { id: tagged, tag: null }
        : { id: tagged.slice(0, index), tag: tagged.slice(index + TAG_SEPARATOR.length) };
}

const taggedMessages = new WeakMap<ChatMessage, ChatMessage>();

/** Cached by identity, so an unchanged row keeps its own. A message only ever belongs to one session. */
export function tagMessages(messages: readonly ChatMessage[], tag: string | null): readonly ChatMessage[] {
    if (tag === null) return messages;
    return messages.map((message) => {
        let tagged = taggedMessages.get(message);
        if (!tagged) {
            const { metadata } = message;
            tagged = {
                ...message,
                id: tagId(message.id, tag),
                ...(metadata?.turnId ? { metadata: { ...metadata, turnId: tagId(metadata.turnId, tag) } } : {}),
            };
            taggedMessages.set(message, tagged);
        }
        return tagged;
    });
}

/** Keys a session's per-turn values by the thread's turn ids. */
export function tagKeys<T>(
    values: Readonly<Record<string, T>> | undefined,
    tag: string | null,
): Readonly<Record<string, T>> {
    if (!values) return {};
    if (tag === null) return values;
    return Object.fromEntries(Object.entries(values).map(([turnId, value]) => [tagId(turnId, tag), value]));
}

/** The values of one session, back under its own turn ids. */
export function pickTaggedKeys<T>(
    values: Readonly<Record<string, T>>,
    tag: string | null,
): Readonly<Record<string, T>> {
    return Object.fromEntries(
        Object.entries(values).flatMap(([key, value]) => {
            const split = splitTaggedId(key);
            return split.tag === tag ? [[split.id, value]] : [];
        }),
    );
}

const settled = new WeakMap<ChatMessage, ChatMessage>();

/** A session that takes no more requests never finishes its last reply, so nothing in it is still streaming. */
export function settleMessages(messages: readonly ChatMessage[]): readonly ChatMessage[] {
    if (!messages.some((message) => message.metadata?.status === 'streaming')) return messages;
    return messages.map((message) => {
        if (message.metadata?.status !== 'streaming') return message;
        let copy = settled.get(message);
        if (!copy) {
            copy = { ...message, metadata: { ...message.metadata, status: 'complete' } };
            settled.set(message, copy);
        }
        return copy;
    });
}

/** Saved threads as earlier parts of the conversation. One whose events eve cannot read is left out. */
export function toThreadSegments(histories: readonly ChatSessionHistory[]): readonly ThreadSegment[] {
    return histories.filter(({ events }) => canHydrate(events)).map(toThreadSegment);
}

function toThreadSegment({ session, events }: ChatSessionHistory): ThreadSegment {
    const tag = segmentTag(session);
    const messages = projectChatMessages(conversationOf(events).messages, events);
    return { sessionId: session.sessionId, tag, events, messages: settleMessages(tagMessages(messages, tag)) };
}

/** One list of messages for the whole conversation. A `/clear` hides everything before it, earlier sessions too. */
export function joinThread(earlier: readonly ThreadSegment[], live: readonly ChatMessage[]): readonly ChatMessage[] {
    if (!earlier.length || live.some(isClearCommandMessage)) return live;
    const from = earlier.findLastIndex((segment) => segment.messages.some(isClearCommandMessage));
    return [...earlier.slice(Math.max(0, from)).flatMap((segment) => segment.messages), ...live];
}
