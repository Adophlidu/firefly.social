import type { ChatMessage } from '@dimensiondev/ui/chatToolTypes';
import { describe, expect, it } from 'vitest';

import { projectMinimalThread, resolveMinimalActivityPlacement } from '#/lib/minimalActivityPlacement.js';

const user: ChatMessage = { id: 'u1', role: 'user', parts: [{ type: 'text', text: 'hi' }] };

function assistant(parts: unknown[], status = 'streaming'): ChatMessage {
    return { id: 'a1', role: 'assistant', metadata: { status }, parts } as unknown as ChatMessage;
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

    it('steps aside while the reply row shows a call in its one-line window', () => {
        expect(resolveMinimalActivityPlacement('streaming', [user, assistant([reasoning])])).toBeNull();
        expect(resolveMinimalActivityPlacement('streaming', [user, assistant([reasoning, runningTool])])).toBeNull();
        expect(resolveMinimalActivityPlacement('streaming', [user, assistant([doneTool])])).toBeNull();
        expect(resolveMinimalActivityPlacement('streaming', [user, assistant([text('done'), runningTool])])).toBeNull();
    });

    it('breathes under the row while it has nothing to show yet', () => {
        expect(resolveMinimalActivityPlacement('streaming', [user, assistant([{ type: 'step-start' }])])).toEqual({
            kind: 'thinking',
            afterIndex: 0,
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
