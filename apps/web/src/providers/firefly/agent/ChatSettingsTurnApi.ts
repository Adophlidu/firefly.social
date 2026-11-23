import { readChatPreferences } from '@dimensiondev/utils/chatPreferences';

import { eveAuthHeaders, eveHost } from '#/providers/firefly/agent/EveApi.js';

/** The `x-firefly-channel` values the agent accepts; each gets its screen's brief and stays out of chat lists. */
export type ChatSettingsChannel = 'memory' | 'skills';

const FIREFLY_CHANNEL_HEADER = 'x-firefly-channel';
const FIREFLY_MODEL_HEADER = 'x-firefly-model';

interface InteractionOption {
    readonly id: string;
    readonly label: string;
    readonly style?: 'primary' | 'danger' | 'default';
}

/** A question or approval the agent opened during a settings turn. */
export interface ChatSettingsInteraction {
    readonly interactionId: string;
    readonly request: {
        readonly kind: string;
        readonly title?: string;
        /** Plain text, never HTML. */
        readonly prompt: string;
        readonly options?: readonly InteractionOption[];
        readonly allowFreeform?: boolean;
    };
}

export interface ChatSettingsAnswer {
    readonly optionId?: string;
    readonly text?: string;
}

export interface ChatSettingsTurnOptions {
    channel: ChatSettingsChannel;
    signal?: AbortSignal;
    /** Shows a card and resolves with the user's choice. Without it a card fails the turn. */
    onInteraction?: (interaction: ChatSettingsInteraction) => Promise<ChatSettingsAnswer>;
}

interface SessionAccepted {
    readonly ok: true;
    readonly sessionId: string;
}

interface StreamEvent {
    readonly type?: string;
    readonly data?: {
        on?: string;
        outcome?: string;
        message?: string;
        error?: string | { message?: string };
        interactionId?: string;
        request?: ChatSettingsInteraction['request'];
    };
}

function errorMessage(body: unknown, fallback: string): string {
    if (typeof body === 'object' && body !== null) {
        const error = (body as { error?: unknown }).error;
        if (typeof error === 'string' && error.trim()) return error;
        if (typeof error === 'object' && error !== null) {
            const nested = (error as { message?: unknown }).message;
            if (typeof nested === 'string' && nested.trim()) return nested;
        }
        const message = (body as { message?: unknown }).message;
        if (typeof message === 'string' && message.trim()) return message;
    }
    return fallback;
}

/**
 * One stored stream line as events: eve 1.0 writes `{ at, facts: [...] }`, older
 * streams one `{ type, data }` per line. Transport (`$eve`) and progress records
 * carry no events.
 */
function eventsOfLine(line: unknown): StreamEvent[] {
    if (typeof line !== 'object' || line === null) return [];
    const facts = (line as { facts?: unknown }).facts;
    if (Array.isArray(facts)) return facts as StreamEvent[];
    return typeof (line as StreamEvent).type === 'string' ? [line as StreamEvent] : [];
}

/**
 * Opens a hidden settings-channel session, sends one message with the user's
 * chat model, and waits until that turn settles. Cards the agent opens go to
 * `onInteraction` and are answered in place. The assistant reply is discarded —
 * callers refresh their list afterwards. Consumes AI quota like any other turn.
 */
export async function runChatSettingsTurn(message: string, options: ChatSettingsTurnOptions): Promise<void> {
    const trimmed = message.trim();
    if (!trimmed) throw new Error('Enter a message.');

    const auth = await eveAuthHeaders();
    const create = await fetch(`${eveHost()}/eve/v1/session`, {
        method: 'POST',
        signal: options.signal,
        headers: {
            ...auth,
            'Content-Type': 'application/json',
            [FIREFLY_CHANNEL_HEADER]: options.channel,
            [FIREFLY_MODEL_HEADER]: readChatPreferences().defaultModel,
        },
        body: JSON.stringify({ message: trimmed }),
    });

    const createBody = (await create.json().catch(() => null)) as SessionAccepted | { ok?: false } | null;
    if (!create.ok || createBody?.ok !== true || typeof createBody.sessionId !== 'string') {
        throw new Error(errorMessage(createBody, 'Could not reach Firefly AI. Try again.'));
    }

    await followTurn(createBody.sessionId, options);
}

async function answerInteraction(
    sessionId: string,
    interactionId: string,
    answer: ChatSettingsAnswer,
    signal?: AbortSignal,
) {
    const auth = await eveAuthHeaders();
    const response = await fetch(`${eveHost()}/eve/v1/session/${encodeURIComponent(sessionId)}`, {
        method: 'POST',
        signal,
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: [{ interactionId, ...answer }] }),
    });
    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(errorMessage(body, 'Could not send your answer. Try again.'));
    }
}

/** Reads the NDJSON stream until the opening turn settles, answering cards on the way. */
async function followTurn(sessionId: string, options: ChatSettingsTurnOptions): Promise<void> {
    const { signal, onInteraction } = options;
    const open = new Map<string, ChatSettingsInteraction>();
    const answered = new Set<string>();
    // Lines read so far; a lease that ends mid-turn reconnects from here.
    let cursor = 0;

    while (true) {
        const auth = await eveAuthHeaders();
        const query = cursor ? `?startIndex=${cursor}` : '';
        const response = await fetch(`${eveHost()}/eve/v1/session/${encodeURIComponent(sessionId)}/stream${query}`, {
            signal,
            headers: auth,
        });
        if (!response.ok) {
            const body = await response.json().catch(() => null);
            throw new Error(errorMessage(body, 'Could not follow Firefly AI. Try again.'));
        }
        if (!response.body) throw new Error('Could not follow Firefly AI. Try again.');

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let reconnect = false;

        try {
            while (!reconnect) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() ?? '';

                for (const raw of lines) {
                    const trimmed = raw.trim();
                    if (!trimmed) continue;

                    let line: unknown;
                    try {
                        line = JSON.parse(trimmed);
                    } catch {
                        continue;
                    }

                    const transport = (line as { $eve?: unknown }).$eve;
                    if (transport === 'stream.lease-ended') {
                        reconnect = true;
                        break;
                    }
                    if (transport !== undefined) continue;
                    cursor += 1;

                    for (const event of eventsOfLine(line)) {
                        const data = event.data;
                        switch (event.type) {
                            case 'turn.settled':
                                if (data?.outcome && data.outcome !== 'completed') {
                                    throw new Error(errorMessage(data, 'Firefly AI could not finish. Try again.'));
                                }
                                return;
                            // Pre-1.0 stream names.
                            case 'turn.completed':
                            case 'session.waiting':
                                return;
                            case 'turn.failed':
                            case 'session.failed':
                                throw new Error(errorMessage(data, 'Firefly AI could not finish. Try again.'));
                            case 'session.ended':
                                if (data?.outcome === 'failed') {
                                    throw new Error(errorMessage(data, 'Firefly AI could not finish. Try again.'));
                                }
                                return;
                            case 'interaction.opened':
                                if (data?.interactionId && data.request) {
                                    open.set(data.interactionId, {
                                        interactionId: data.interactionId,
                                        request: data.request,
                                    });
                                }
                                break;
                            case 'interaction.settled':
                                if (data?.interactionId) open.delete(data.interactionId);
                                break;
                            case 'turn.paused':
                            case 'turn.waiting': {
                                const pending = [...open.values()].filter(
                                    ({ interactionId }) => !answered.has(interactionId),
                                );
                                if (!onInteraction || !pending.length) {
                                    throw new Error('Firefly AI asked a question. Try a clearer request.');
                                }
                                for (const interaction of pending) {
                                    const answer = await onInteraction(interaction);
                                    answered.add(interaction.interactionId);
                                    await answerInteraction(sessionId, interaction.interactionId, answer, signal);
                                }
                                break;
                            }
                            default:
                                break;
                        }
                    }
                }
            }
        } finally {
            reader.releaseLock();
        }

        if (!reconnect) throw new Error('Firefly AI stopped unexpectedly. Try again.');
    }
}
