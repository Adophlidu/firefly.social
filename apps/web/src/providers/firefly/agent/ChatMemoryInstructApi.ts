import { readChatPreferences } from '@dimensiondev/utils/chatPreferences';

import { eveAuthHeaders, eveHost } from '#/providers/firefly/agent/EveApi.js';

/** Same allowlisted value the agent stores as `channel: "memory"`. */
export const MEMORY_SESSION_CHANNEL = 'memory';

const FIREFLY_CHANNEL_HEADER = 'x-firefly-channel';
const FIREFLY_MODEL_HEADER = 'x-firefly-model';

/**
 * Prompt the Memory settings screen sends when the user is editing one key.
 * The key itself must not change; the model overwrites that key's value only.
 */
export function memoryInstructMessage(text: string, key?: string): string {
    const trimmed = text.trim();
    if (!key) return trimmed;
    return [
        `Update the memory with key "${key}" only.`,
        'Do not rename the key, invent a different key, or change any other memory.',
        "Overwrite this key's value to match the request below.",
        '',
        trimmed,
    ].join('\n');
}

interface EveSessionAccepted {
    readonly ok: true;
    readonly sessionId: string;
}

interface EveStreamEvent {
    readonly type?: string;
    readonly data?: { on?: string; message?: string; error?: string };
}

function eveErrorMessage(body: unknown, fallback: string): string {
    if (typeof body === 'object' && body !== null) {
        const error = (body as { error?: unknown }).error;
        if (typeof error === 'string' && error.trim()) return error;
        const message = (body as { message?: unknown }).message;
        if (typeof message === 'string' && message.trim()) return message;
    }
    return fallback;
}

/**
 * Opens a hidden `channel: "memory"` session, sends one message, and waits
 * until that turn settles. The assistant reply is discarded — callers refresh
 * the memory list afterwards. Consumes AI quota like any other turn.
 */
export async function instructChatMemory(
    text: string,
    options: { key?: string; signal?: AbortSignal } = {},
): Promise<void> {
    const message = memoryInstructMessage(text, options.key);
    if (!message) throw new Error('Enter a message.');

    const auth = await eveAuthHeaders();
    const model = readChatPreferences().defaultModel;
    const create = await fetch(`${eveHost()}/eve/v1/session`, {
        method: 'POST',
        signal: options.signal,
        headers: {
            ...auth,
            'Content-Type': 'application/json',
            [FIREFLY_CHANNEL_HEADER]: MEMORY_SESSION_CHANNEL,
            [FIREFLY_MODEL_HEADER]: model,
        },
        body: JSON.stringify({ message }),
    });

    const createBody = (await create.json().catch(() => null)) as EveSessionAccepted | { ok?: false } | null;
    if (!create.ok || createBody?.ok !== true || typeof createBody.sessionId !== 'string') {
        throw new Error(eveErrorMessage(createBody, 'Could not start a memory update. Try again.'));
    }

    await waitForMemoryTurn(createBody.sessionId, options.signal);
}

/** Reads the NDJSON event stream until the opening turn finishes or fails. */
async function waitForMemoryTurn(sessionId: string, signal?: AbortSignal): Promise<void> {
    const auth = await eveAuthHeaders();
    const response = await fetch(`${eveHost()}/eve/v1/session/${encodeURIComponent(sessionId)}/stream`, {
        signal,
        headers: auth,
    });

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(eveErrorMessage(body, 'Could not follow the memory update. Try again.'));
    }
    if (!response.body) throw new Error('Could not follow the memory update. Try again.');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) continue;

                let event: EveStreamEvent;
                try {
                    event = JSON.parse(trimmed) as EveStreamEvent;
                } catch {
                    continue;
                }

                if (event.type === 'turn.completed' || event.type === 'session.waiting') {
                    return;
                }
                if (event.type === 'turn.failed' || event.type === 'session.failed') {
                    throw new Error(eveErrorMessage(event.data, 'The memory update failed. Try again.'));
                }
                // Memory settings has no UI for approvals or questions — bail out
                // rather than leave the turn parked forever.
                if (event.type === 'turn.waiting' && event.data?.on === 'input') {
                    throw new Error('The agent asked a question. Try a clearer request.');
                }
            }
        }
    } finally {
        reader.releaseLock();
    }

    throw new Error('The memory update ended unexpectedly. Try again.');
}
