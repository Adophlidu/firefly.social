import type { ChatMessage, ChatMessagePart, ChatToolPart } from '#/chatToolTypes.js';
import { describe, expect, it } from 'vitest';

import {
    isMinimalVisiblePart,
    minimalWindowPart,
    projectMinimalMessage,
    resolveMinimalActivity,
} from '#/minimalActivity.js';

function assistant(parts: ChatMessagePart[]): ChatMessage {
    return { id: 'a1', role: 'assistant', metadata: { status: 'streaming' }, parts };
}

function tool(state: ChatToolPart['state'], toolName = 'web_search'): ChatToolPart {
    return { type: 'dynamic-tool', toolCallId: `call-${toolName}-${state}`, toolName, state, input: {} };
}

const reasoning: ChatMessagePart = { type: 'reasoning', text: 'Let me check', state: 'streaming' };
const streamingText: ChatMessagePart = { type: 'text', text: 'Hel', state: 'streaming' };
const doneText: ChatMessagePart = { type: 'text', text: 'Hello', state: 'done' };

describe('projectMinimalMessage', () => {
    it('drops reasoning and background tool calls but keeps the reply and HITL cards', () => {
        const question = tool('input-available', 'ask_question');
        const approval = tool('approval-requested', 'bash');
        const message = assistant([reasoning, tool('output-available'), question, approval, doneText]);

        expect(projectMinimalMessage(message).parts).toEqual([question, approval, doneText]);
        expect(isMinimalVisiblePart({ type: 'step-start' })).toBe(true);
    });

    it('returns the same message when nothing is dropped', () => {
        const message = assistant([doneText]);
        expect(projectMinimalMessage(message)).toBe(message);
    });
});

describe('resolveMinimalActivity', () => {
    it('breathes before any content and while reasoning', () => {
        expect(resolveMinimalActivity(assistant([]))).toBe('thinking');
        expect(resolveMinimalActivity(assistant([{ type: 'step-start' }, reasoning]))).toBe('thinking');
    });

    it('spins while a tool runs', () => {
        expect(resolveMinimalActivity(assistant([reasoning, tool('input-streaming')]))).toBe('tool');
        expect(resolveMinimalActivity(assistant([tool('input-available'), reasoning]))).toBe('tool');
    });

    it('breathes again after tools settle and before the next step', () => {
        expect(resolveMinimalActivity(assistant([reasoning, tool('output-available')]))).toBe('thinking');
        expect(resolveMinimalActivity(assistant([tool('output-error')]))).toBe('thinking');
    });

    it('shows nothing while the reply streams or a card waits on the user', () => {
        expect(resolveMinimalActivity(assistant([reasoning, tool('output-available'), streamingText]))).toBeNull();
        expect(resolveMinimalActivity(assistant([tool('input-available', 'ask_question')]))).toBeNull();
        expect(resolveMinimalActivity(assistant([tool('approval-requested', 'bash')]))).toBeNull();
        expect(resolveMinimalActivity(assistant([doneText]))).toBeNull();
    });
});

describe('minimalWindowPart', () => {
    it('features the running call, then streaming reasoning, of the open run', () => {
        const running = tool('input-available');
        expect(minimalWindowPart(assistant([reasoning, running]))?.part).toBe(running);
        expect(minimalWindowPart(assistant([tool('output-available'), reasoning]))?.part).toBe(reasoning);
    });

    it('keeps the last call in the window between steps', () => {
        const done = tool('output-available');
        expect(minimalWindowPart(assistant([done]))?.index).toBe(0);
    });

    it('empties once reply text closes the run, a card waits, or the turn settles', () => {
        expect(minimalWindowPart(assistant([tool('output-available'), streamingText]))).toBeUndefined();
        expect(minimalWindowPart(assistant([tool('input-available', 'ask_question')]))).toBeUndefined();
        expect(
            minimalWindowPart({
                ...assistant([reasoning, tool('output-available')]),
                metadata: { status: 'complete' },
            }),
        ).toBeUndefined();
        expect(minimalWindowPart(assistant([]))).toBeUndefined();
    });
});
