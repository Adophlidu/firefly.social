import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { describe, expect, it } from 'vitest';

import type { ChatSessionHistory } from '#/lib/api.js';
import { historyNeedsResume } from '#/lib/historyNeedsResume.js';
import { canHydrate } from '#/lib/sessionEvents.js';
import {
    content,
    contextChange,
    modelRun,
    modelSettled,
    sessionStarted,
    sessionStream,
    turnSettled,
    userMessage,
} from '#/lib/testing/sessionStream.js';
import {
    joinThread,
    pickTaggedKeys,
    splitTaggedId,
    tagId,
    tagKeys,
    tagMessages,
    toThreadSegments,
} from '#/lib/threadSegments.js';
import { collectTurnEndTimes, collectUserMessageTimes } from '#/lib/timeSeparators.js';

function turn(start: string, text: string, settle = true) {
    const stream = sessionStream(start)
        .commit(sessionStarted(), ...userMessage('turn_0', `d-${text}`, text))
        .commit(...modelRun('turn_0', 'run_0'))
        .commit(content('turn_0', 'run_0', 'part_0', `re: ${text}`));
    return settle ? stream.commit(modelSettled('turn_0', 'run_0'), ...turnSettled('turn_0', `d-${text}`)) : stream;
}

const history = (
    sessionId: string,
    continuedFrom: string | null,
    events: ChatSessionHistory['events'],
): ChatSessionHistory => ({ session: { sessionId, continuedFrom }, events }) as unknown as ChatSessionHistory;

const texts = (messages: readonly ChatMessage[]) =>
    messages.map((message) => message.parts.map((part) => (part.type === 'text' ? part.text : '')).join(''));

describe('tagged ids', () => {
    it('round-trips, and leaves the first session of a thread bare', () => {
        expect(splitTaggedId(tagId('turn_0', 'wrun_B'))).toEqual({ id: 'turn_0', tag: 'wrun_B' });
        expect(splitTaggedId(tagId('turn_0', null))).toEqual({ id: 'turn_0', tag: null });
    });

    it('gives each session back its own per-turn values', () => {
        const merged = { ...tagKeys({ turn_0: 'like' }, null), ...tagKeys({ turn_0: 'dislike' }, 'wrun_B') };
        expect(pickTaggedKeys(merged, null)).toEqual({ turn_0: 'like' });
        expect(pickTaggedKeys(merged, 'wrun_B')).toEqual({ turn_0: 'dislike' });
    });

    it('keeps the identity of an unchanged message', () => {
        const message: ChatMessage = { id: 'm', role: 'assistant', parts: [], metadata: { turnId: 'turn_0' } };
        const [first] = tagMessages([message], 'wrun_B');
        expect(first).toMatchObject({ id: 'm@wrun_B', metadata: { turnId: 'turn_0@wrun_B' } });
        expect(tagMessages([message], 'wrun_B')[0]).toBe(first);
    });
});

describe('thread segments', () => {
    const segments = toThreadSegments([
        history('wrun_A', null, turn('2026-11-01T00:00:00.000Z', 'one').events),
        history('wrun_B', 'wrun_A', turn('2026-12-01T00:00:00.000Z', 'two').events),
    ]);

    it('shows several sessions as one thread without clashing ids', () => {
        const messages = joinThread(segments, []);
        expect(texts(messages)).toEqual(['one', 're: one', 'two', 're: two']);
        expect(new Set(messages.map((message) => message.id)).size).toBe(4);
        expect(messages.map((message) => message.metadata?.turnId)).toEqual([
            'turn_0',
            'turn_0',
            'turn_0@wrun_B',
            'turn_0@wrun_B',
        ]);
    });

    it('times each session by its own events', () => {
        const [, second] = segments;
        const { events, messages, tag } = second!;
        const at = collectUserMessageTimes(events, messages, tag).get(messages[0]!.id);
        expect(new Date(at!).toISOString()).toBe('2026-12-01T00:00:00.000Z');
        expect([...collectTurnEndTimes(events, tag).keys()]).toEqual(['turn_0@wrun_B']);
    });

    it('settles a reply the old session never finished', () => {
        const [segment] = toThreadSegments([
            history('wrun_A', null, turn('2026-11-01T00:00:00.000Z', 'one', false).events),
        ]);
        expect(segment!.messages.map((message) => message.metadata?.status)).not.toContain('streaming');
    });

    it('hides what a later /clear cleared, earlier sessions included', () => {
        const cleared = turn('2026-12-01T00:00:00.000Z', 'two');
        for (const facts of contextChange('c1', 'clear', 'd-clear')) cleared.commit(...facts);

        const [first, second] = toThreadSegments([
            history('wrun_A', null, turn('2026-11-01T00:00:00.000Z', 'one').events),
            history('wrun_B', 'wrun_A', cleared.events),
        ]);
        expect(texts(joinThread([first!, second!], []))).toEqual(['/clear']);
        expect(texts(joinThread([first!], second!.messages))).toEqual(['/clear']);
    });

    it('opens a continuation that has no message yet', () => {
        expect(canHydrate([])).toBe(true);
        expect(historyNeedsResume([])).toBe(false);
    });
});
