import { describe, expect, it } from 'vitest';

import { compactDeltas } from '#/lib/compactDeltas.js';

const meta = (id: string, deliveryIds = ['d1']) => ({ at: '2026-11-03T00:00:00.000Z', id, deliveryIds });
const reasoning = (delta: string, id: string, stepIndex = 0) => ({
    type: 'reasoning.appended',
    data: { reasoningDelta: delta, sequence: 0, stepIndex, turnId: 't1' },
    meta: meta(id),
});

describe('compactDeltas', () => {
    it('merges a run of adjacent deltas into the first event', () => {
        expect(compactDeltas([reasoning('Let', 'e1'), reasoning(' me', 'e2'), reasoning(' think', 'e3')])).toEqual([
            reasoning('Let me think', 'e1'),
        ]);
    });

    it('keeps runs apart across steps, tool calls, deliveries and other events', () => {
        const input = (delta: string, id: string, callId: string) => ({
            type: 'action.input.appended',
            data: { callId, inputTextDelta: delta, sequence: 0, stepIndex: 0, toolName: 'web_search', turnId: 't1' },
            meta: meta(id),
        });
        const completed = { type: 'reasoning.completed', data: { turnId: 't1' }, meta: meta('e5') };
        const otherDelivery = { ...reasoning('f', 'e7'), meta: meta('e7', ['d2']) };
        const events = [
            reasoning('a', 'e1', 0),
            reasoning('b', 'e2', 1),
            input('{', 'e3', 'c1'),
            input('}', 'e4', 'c2'),
            completed,
            reasoning('e', 'e6', 1),
            otherDelivery,
        ];

        expect(compactDeltas(events)).toEqual(events);
    });

    it('does not mutate its input', () => {
        const events = [reasoning('a', 'e1'), reasoning('b', 'e2')];
        const snapshot = structuredClone(events);

        compactDeltas(events);

        expect(events).toEqual(snapshot);
    });
});
