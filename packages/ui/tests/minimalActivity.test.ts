import type { ChatMessage, ChatMessagePart, ChatToolPart } from '#/chatToolTypes.js';
import { describe, expect, it } from 'vitest';

import { isMinimalVisiblePart, projectMinimalMessage, resolveMinimalActivity } from '#/minimalActivity.js';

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
