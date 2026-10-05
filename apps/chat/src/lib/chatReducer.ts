import {
    defaultMessageReducer,
    type EveAgentReducer,
    type EveAgentReducerEvent,
    type EveMessageData,
    type EveMessagePart,
} from 'eve/client';

import { clearCommandMessageId, createClearCommandMessage } from '#/lib/clearCommand.js';

export interface OptimisticUserFilePart {
    readonly mediaType: string;
    readonly url: string;
    readonly filename?: string;
    readonly size?: number;
}

export interface PendingOptimisticUserTurn {
    readonly text: string;
    readonly files: readonly OptimisticUserFilePart[];
}

/**
 * Eve's default reducer stringifies `UserContent` file parts as `[file: name]`
 * on `client.message.submitted`. Stash the real file parts here so the
 * optimistic user row can render thumbnails until `message.received`.
 */
let pendingOptimisticUserTurn: PendingOptimisticUserTurn | null = null;

export function setPendingOptimisticUserTurn(turn: PendingOptimisticUserTurn | null): void {
    pendingOptimisticUserTurn = turn;
}

function optimisticUserMessageId(submissionId: string): string {
    return `optimistic:${submissionId}:user`;
}

function withOptimisticFileParts(data: EveMessageData, submissionId: string): EveMessageData {
    const pending = pendingOptimisticUserTurn;
    if (!pending?.files.length) return data;

    const id = optimisticUserMessageId(submissionId);
    return {
        messages: data.messages.map((message) => {
            if (message.id !== id) return message;
            const parts: EveMessagePart[] = [];
            if (pending.text) parts.push({ type: 'text', text: pending.text });

            for (const file of pending.files) {
                parts.push({
                    type: 'file',
                    mediaType: file.mediaType,
                    url: file.url,
                    filename: file.filename,
                    size: file.size,
                });
            }

            return { ...message, parts };
        }),
    };
}

/**
 * eve's default reducer ignores `context.cleared`, so a replayed history
 * after `/clear` would still render the forgotten turns. Restart the
 * projection at that boundary with the `/clear` command as its first row.
 */
export function createChatReducer(): EveAgentReducer<EveMessageData> {
    const inner = defaultMessageReducer();
    return {
        initial: () => inner.initial(),
        reduce(data: EveMessageData, event: EveAgentReducerEvent): EveMessageData {
            if (event.type === 'context.cleared') {
                pendingOptimisticUserTurn = null;
                return { messages: [createClearCommandMessage(clearCommandMessageId(event), 'complete')] };
            }

            const next = inner.reduce(data, event);
            if (event.type === 'message.received') {
                pendingOptimisticUserTurn = null;
                return next;
            }
            if (event.type !== 'client.message.submitted' && event.type !== 'client.message.failed') {
                return next;
            }

            const patched = withOptimisticFileParts(next, event.data.submissionId);

            if (event.type === 'client.message.failed') pendingOptimisticUserTurn = null;

            return patched;
        },
    };
}
