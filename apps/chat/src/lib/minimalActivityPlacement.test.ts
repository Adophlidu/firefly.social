import type { EveMessage } from 'eve/client';
import { describe, expect, it } from 'vitest';

import { projectMinimalThread, resolveMinimalActivityPlacement } from '#/lib/minimalActivityPlacement.js';

const user: EveMessage = { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'hi' }] };

function assistant(parts: unknown[], status = 'streaming'): EveMessage {
    return { id: 'a1', role: 'assistant', metadata: { status }, parts } as unknown as EveMessage;
}

const reasoning = { type: 'reasoning', text: 'Thinking it over', state: 'streaming' };
const runningTool = {
    type: 'dynamic-tool',
    toolCallId: 'c1',
    toolName: 'web_search',
    state: 'input-available',
    input: {},
};
const doneTool = { ...runningTool, state: 'output-available', output: {} };
const text = (state: string) => ({ type: 'text', text: 'Hello', state });

describe('resolveMinimalActivityPlacement', () => {
    it('breathes under the user row before the reply has a row', () => {
        expect(resolveMinimalActivityPlacement('submitted', [user])).toEqual({ kind: 'thinking', afterIndex: 0 });
        expect(resolveMinimalActivityPlacement('streaming', [user])).toEqual({ kind: 'thinking', afterIndex: 0 });
    });

    it('breathes while reasoning and spins while a tool runs', () => {
        expect(resolveMinimalActivityPlacement('streaming', [user, assistant([reasoning])])?.kind).toBe('thinking');
        expect(resolveMinimalActivityPlacement('streaming', [user, assistant([reasoning, runningTool])])?.kind).toBe(
            'tool',
        );
        expect(resolveMinimalActivityPlacement('streaming', [user, assistant([runningTool, doneTool])])?.kind).toBe(
            'tool',
        );
    });

    it('keeps the indicator under earlier reply text while a later tool runs', () => {
        expect(resolveMinimalActivityPlacement('streaming', [user, assistant([text('done'), runningTool])])).toEqual({
            kind: 'tool',
            afterIndex: 1,
        });
    });

    it('hides once the reply text streams and when the turn is over', () => {
        expect(
            resolveMinimalActivityPlacement('streaming', [user, assistant([doneTool, text('streaming')])]),
        ).toBeNull();
        expect(
            resolveMinimalActivityPlacement('ready', [user, assistant([reasoning, text('done')], 'complete')]),
        ).toBeNull();
        // A stopped row left `streaming` belongs to a finished turn.
        expect(resolveMinimalActivityPlacement('streaming', [assistant([reasoning]), user])).toEqual({
            kind: 'thinking',
            afterIndex: 1,
        });
    });
});

describe('projectMinimalThread', () => {
    it('restores a settled turn as the reply alone', () => {
        const [, reply] = projectMinimalThread([user, assistant([reasoning, doneTool, text('done')], 'complete')]);
        expect(reply?.parts).toEqual([text('done')]);
    });
});
