import type { SessionStreamEvent } from 'eve/client';
import { createStreamChecker } from 'eve/events';

/**
 * Builds stream v27 events the way eve's client reads them: one stored line
 * per `commit` (its facts share `meta.at`; like every real reader, the last
 * one is marked `endOfLine: true` and the others `false`) or `progress`
 * record, positions counted in lines.
 * eve's stream checker validates every line, so fixtures stay well formed.
 */

interface Fact {
    readonly type: string;
    readonly scope?: Record<string, string>;
    readonly data: unknown;
}

export interface SessionStreamBuilder {
    readonly events: SessionStreamEvent[];
    commit(...facts: Fact[]): SessionStreamBuilder;
    progress(record: Fact): SessionStreamBuilder;
}

export function sessionStream(start = '2026-11-13T00:00:00.000Z'): SessionStreamBuilder {
    const checker = createStreamChecker();
    const base = Date.parse(start);
    let line = 0;
    const events: SessionStreamEvent[] = [];
    const at = () => new Date(base + line * 1000).toISOString();
    const builder: SessionStreamBuilder = {
        events,
        commit(...facts) {
            const stored = { at: at(), facts };
            const violations = checker.check(stored as never, line);
            if (violations.length) throw new Error(`Invalid fixture line ${line}: ${JSON.stringify(violations)}`);
            facts.forEach((fact, index) => {
                events.push({
                    ...fact,
                    meta: {
                        position: { line, index },
                        at: stored.at,
                        endOfLine: index === facts.length - 1,
                    },
                } as SessionStreamEvent);
            });
            line += 1;
            return builder;
        },
        progress(record) {
            events.push({
                ...record,
                meta: { position: { line, index: 0 }, at: at(), endOfLine: true },
            } as SessionStreamEvent);
            line += 1;
            return builder;
        },
    };
    return builder;
}

export const sessionStarted = (): Fact => ({
    type: 'session.started',
    data: { runtime: { agentId: 'firefly', eveVersion: '1.0.0-rc.13' } },
});

/** A person's message admitted, starting `turnId`, and consumed by it. */
export function userMessage(
    turnId: string,
    deliveryId: string,
    text: string,
    options: {
        follows?: string | null;
        files?: ReadonlyArray<{ mediaType: string; filename?: string; url?: string }>;
    } = {},
): Fact[] {
    return [
        { type: 'delivery.admitted', data: { deliveryId, source: { channel: 'eve' } } },
        {
            type: 'turn.started',
            scope: { turnId },
            data: { turnId, cause: { deliveryId }, follows: options.follows ?? null },
        },
        {
            type: 'delivery.consumed',
            scope: { turnId },
            data: {
                deliveryId,
                turnId,
                parts: [
                    ...(text ? [{ kind: 'text', text }] : []),
                    ...(options.files ?? []).map((file) => ({ kind: 'file', ...file })),
                ],
            },
        },
    ];
}

export const modelRun = (turnId: string, runId: string): Fact[] => [
    { type: 'model.requested', scope: { turnId, runId }, data: { runId, owner: { turnId } } },
    { type: 'model.started', scope: { turnId, runId }, data: { runId, modelId: 'flash', attempt: 1 } },
];

export const modelSettled = (turnId: string, runId: string, finishReason = 'stop'): Fact => ({
    type: 'model.settled',
    scope: { turnId, runId },
    data: { runId, outcome: 'completed', finishReason },
});

export const content = (
    turnId: string,
    runId: string,
    partId: string,
    value: string,
    kind: 'text' | 'reasoning' = 'text',
    phase: 'reply' | 'narration' = 'reply',
): Fact => ({
    type: 'content.completed',
    scope: { turnId, runId },
    data: { partId, runId, kind, value, phase },
});

export const contentDelta = (turnId: string, runId: string, partId: string, delta: string, kind?: string): Fact => ({
    type: 'content.delta',
    scope: { turnId, runId },
    data: { partId, delta, ...(kind ? { kind } : {}) },
});

export const callRequested = (
    turnId: string,
    runId: string,
    callId: string,
    name: string,
    input: unknown,
    kind: 'tool' | 'skill' | 'agent' = 'tool',
): Fact => ({
    type: 'call.requested',
    scope: { turnId, runId },
    data: { callId, owner: { runId }, capability: { kind, name }, input },
});

export const callStarted = (turnId: string, callId: string): Fact => ({
    type: 'call.started',
    scope: { turnId },
    data: { callId },
});

export const callSettled = (
    turnId: string,
    callId: string,
    outcome: 'completed' | 'failed' | 'rejected' | 'interrupted' = 'completed',
    extra: Record<string, unknown> = {},
): Fact => ({
    type: 'call.settled',
    scope: { turnId },
    data: { callId, outcome, ...extra },
});

export const interactionOpened = (
    turnId: string,
    interactionId: string,
    subject: Record<string, string>,
    request: Record<string, unknown>,
): Fact => ({
    type: 'interaction.opened',
    scope: { turnId },
    data: { interactionId, subject, request },
});

export const interactionSettled = (
    turnId: string,
    interactionId: string,
    outcome: string,
    extra: Record<string, unknown> = {},
): Fact => ({
    type: 'interaction.settled',
    scope: { turnId },
    data: { interactionId, outcome, ...extra },
});

export const turnPaused = (turnId: string, interactionIds: readonly string[]): Fact => ({
    type: 'turn.paused',
    scope: { turnId },
    data: { turnId, awaiting: interactionIds.map((interactionId) => ({ interactionId })) },
});

/** The turn ending, with the delivery it answered, in one line. */
export function turnSettled(
    turnId: string,
    deliveryId: string,
    outcome: 'completed' | 'failed' | 'cancelled' = 'completed',
    extra: Record<string, unknown> = {},
): Fact[] {
    return [
        { type: 'turn.settled', scope: { turnId }, data: { turnId, outcome, ...extra } },
        {
            type: 'delivery.settled',
            data: { deliveryId, outcome: outcome === 'completed' ? 'handled' : 'failed', turnId },
        },
    ];
}

/** A manual context change from a control delivery: `/clear` or `/compact`. */
export function contextChange(changeId: string, kind: 'clear' | 'compaction', deliveryId: string): Fact[][] {
    return [
        [
            {
                type: 'delivery.admitted',
                data: { deliveryId, source: { control: kind === 'clear' ? 'clear' : 'compact' } },
            },
            { type: 'context.started', scope: { changeId }, data: { changeId, kind, cause: { deliveryId } } },
        ],
        [
            {
                type: 'context.settled',
                scope: { changeId },
                data: { changeId, kind, outcome: 'completed', ...(kind === 'clear' ? { selects: null } : {}) },
            },
            { type: 'delivery.settled', data: { deliveryId, outcome: 'applied' } },
        ],
    ];
}
