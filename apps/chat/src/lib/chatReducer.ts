import {
    defaultMessageReducer,
    type EveAgentReducer,
    type EveAgentReducerEvent,
    type EveMessageData,
    type EveMessagePart,
} from 'eve/client';

import { clearCommandMessageId, createClearCommandMessage } from '#/lib/clearCommand.js';
import { compactCommandMessageId, createCompactCommandMessage } from '#/lib/compactCommand.js';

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

function withOptimisticFileParts(
    data: EveMessageData,
    submissionId: string,
    pending: PendingOptimisticUserTurn | null,
): EveMessageData {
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
 * The received echo carries either no URL (dropped `data:`) or the library's
 * authenticated content URL, which an `<img>` cannot load until it is fetched.
 * Keep the local preview URLs instead, matched by order.
 */
function withReceivedFileUrls(
    data: EveMessageData,
    messageId: string,
    files: readonly OptimisticUserFilePart[],
): EveMessageData {
    if (files.length === 0) return data;
    const received = data.messages.find((message) => message.id === messageId);
    if (!received) return data;

    let fileIndex = 0;
    const parts = received.parts.map((part) => {
        if (part.type !== 'file') return part;
        const local = files[fileIndex];
        fileIndex += 1;
        return local ? { ...part, url: local.url } : part;
    });

    return {
        ...data,
        messages: data.messages.map((message) => (message === received ? { ...message, parts } : message)),
    };
}

/**
 * A manual `/compact` runs as its own turn and never receives a message.
 * Automatic compaction emits the same event inside a turn that already has
 * one; that turn must not grow a command row.
 */
function isManualCompactionTurn(messages: EveMessageData['messages'], turnId: string): boolean {
    return !messages.some((message) => message.metadata?.turnId === turnId);
}

/**
 * eve's default reducer ignores `context.cleared` and `compaction.completed`.
 * `/clear` restarts the projection at that boundary. `/compact` keeps the
 * thread and appends the command where the manual compaction happened.
 */
export function createChatReducer(): EveAgentReducer<EveMessageData> {
    const inner = defaultMessageReducer();
    // eve rebuilds its projection from scratch whenever it withdraws an
    // optimistic row (every confirmed send), replaying every event through
    // this reducer with the pending slot already consumed. Remember which files
    // each row took the first time so a replay reproduces the same thumbnails
    // instead of dropping them or stealing the next send's files.
    const submittedFiles = new Map<string, PendingOptimisticUserTurn | null>();
    const receivedFiles = new Map<string, readonly OptimisticUserFilePart[]>();

    return {
        initial: () => inner.initial(),
        reduce(data: EveMessageData, event: EveAgentReducerEvent): EveMessageData {
            if (event.type === 'context.cleared') {
                pendingOptimisticUserTurn = null;
                return { messages: [createClearCommandMessage(clearCommandMessageId(event), 'complete')] };
            }

            if (event.type === 'compaction.completed' && isManualCompactionTurn(data.messages, event.data.turnId)) {
                return {
                    messages: [
                        ...data.messages,
                        createCompactCommandMessage(compactCommandMessageId(event), 'complete'),
                    ],
                };
            }

            const next = inner.reduce(data, event);
            if (event.type === 'message.received') {
                // Mirrors eve's received-row id.
                const id = `${event.meta.id ?? `${event.data.turnId}:${event.data.sequence}`}:user`;
                let files = receivedFiles.get(id);
                if (!files) {
                    // First time this echo is seen: it confirms the pending send.
                    files = pendingOptimisticUserTurn?.files ?? [];
                    pendingOptimisticUserTurn = null;
                    receivedFiles.set(id, files);
                }
                return withReceivedFileUrls(next, id, files);
            }
            if (event.type !== 'client.message.submitted' && event.type !== 'client.message.failed') {
                return next;
            }

            const { submissionId } = event.data;
            let pending = submittedFiles.get(submissionId);
            if (pending === undefined) {
                pending = pendingOptimisticUserTurn;
                submittedFiles.set(submissionId, pending);
            }
            const patched = withOptimisticFileParts(next, submissionId, pending);

            if (event.type === 'client.message.failed') pendingOptimisticUserTurn = null;

            return patched;
        },
    };
}
