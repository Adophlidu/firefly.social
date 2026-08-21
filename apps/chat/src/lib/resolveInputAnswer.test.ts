import type { EveDynamicToolPart } from 'eve/client';
import { describe, expect, it } from 'vitest';

import { isQuestionInputPart, resolveInputAnswer, resolveInputPrompt } from '#/lib/resolveInputAnswer.js';

function questionPart(overrides: Partial<EveDynamicToolPart> & Pick<EveDynamicToolPart, 'state'>): EveDynamicToolPart {
    return {
        type: 'dynamic-tool',
        toolCallId: 'call-1',
        toolName: 'ask_question',
        input: { prompt: 'Which one?', options: [] },
        toolMetadata: {
            eve: {
                kind: 'tool-call',
                name: 'ask_question',
                inputRequest: {
                    kind: 'question',
                    prompt: 'Which one?',
                    requestId: 'req-1',
                    allowFreeform: true,
                    options: [
                        { id: 'aave', label: 'AAVE（Aave）' },
                        { id: 'other', label: '其他 AV 项目' },
                    ],
                },
            },
        },
        ...overrides,
    } as EveDynamicToolPart;
}

describe('resolveInputAnswer', () => {
    it('returns undefined while the question is still pending', () => {
        expect(resolveInputAnswer(questionPart({ state: 'approval-requested' }))).toBeUndefined();
    });

    it('uses the selected option label from the client response', () => {
        const part = questionPart({
            state: 'approval-responded',
            toolMetadata: {
                eve: {
                    kind: 'tool-call',
                    name: 'ask_question',
                    inputRequest: {
                        kind: 'question',
                        prompt: 'Which one?',
                        requestId: 'req-1',
                        options: [
                            { id: 'aave', label: 'AAVE（Aave）' },
                            { id: 'other', label: '其他 AV 项目' },
                        ],
                    },
                    inputResponse: { requestId: 'req-1', optionId: 'aave' },
                },
            },
        });
        expect(resolveInputAnswer(part)).toBe('AAVE（Aave）');
    });

    it('uses freeform text from the client response', () => {
        const part = questionPart({
            state: 'approval-responded',
            toolMetadata: {
                eve: {
                    kind: 'tool-call',
                    name: 'ask_question',
                    inputRequest: {
                        kind: 'question',
                        prompt: 'Which one?',
                        requestId: 'req-1',
                    },
                    inputResponse: { requestId: 'req-1', text: 'Just Aave' },
                },
            },
        });
        expect(resolveInputAnswer(part)).toBe('Just Aave');
    });

    it('uses the tool output when history has no client response event', () => {
        const part = questionPart({
            state: 'output-available',
            output: { optionId: 'other', status: 'answered' },
        });
        expect(resolveInputAnswer(part)).toBe('其他 AV 项目');
    });

    it('unwraps AI SDK json envelopes on the tool output', () => {
        const part = questionPart({
            state: 'output-available',
            output: { type: 'json', value: { optionId: 'aave', status: 'answered' } },
        });
        expect(resolveInputAnswer(part)).toBe('AAVE（Aave）');
    });

    it('parses a JSON-string tool output', () => {
        const part = questionPart({
            state: 'output-available',
            output: '{"optionId":"other","status":"answered"}',
        });
        expect(resolveInputAnswer(part)).toBe('其他 AV 项目');
    });

    it('uses a stored response when history replay left the question pending', () => {
        const part = questionPart({ state: 'approval-requested' });
        expect(resolveInputAnswer(part, { optionId: 'aave' })).toBe('AAVE（Aave）');
    });

    it('uses stored freeform text when history replay left the question pending', () => {
        const part = questionPart({ state: 'approval-requested' });
        expect(resolveInputAnswer(part, { text: 'Just Aave' })).toBe('Just Aave');
    });

    it('resolves a stored option from the tool input when inputRequest options are missing', () => {
        const part = questionPart({
            state: 'approval-requested',
            input: {
                prompt: 'Which one?',
                options: [
                    { id: 'aave', label: 'AAVE（Aave）' },
                    { id: 'other', label: '其他 AV 项目' },
                ],
            },
            toolMetadata: {
                eve: {
                    kind: 'tool-call',
                    name: 'ask_question',
                    inputRequest: { kind: 'question', prompt: 'Which one?', requestId: 'req-1' },
                },
            },
        });
        expect(resolveInputAnswer(part, { optionId: 'other' })).toBe('其他 AV 项目');
    });
});

describe('isQuestionInputPart', () => {
    it('recognizes ask_question tools', () => {
        expect(isQuestionInputPart(questionPart({ state: 'approval-requested' }))).toBe(true);
    });
});

describe('resolveInputPrompt', () => {
    it('reads the question from inputRequest.prompt', () => {
        expect(resolveInputPrompt(questionPart({ state: 'approval-requested' }))).toBe('Which one?');
    });

    it('falls back to the tool input prompt when inputRequest has none', () => {
        const part = questionPart({
            state: 'approval-requested',
            input: { prompt: 'Pick a chain', options: [] },
            toolMetadata: {
                eve: {
                    kind: 'tool-call',
                    name: 'ask_question',
                    inputRequest: {
                        kind: 'question',
                        prompt: '   ',
                        requestId: 'req-1',
                        allowFreeform: true,
                    },
                },
            },
        });
        expect(resolveInputPrompt(part)).toBe('Pick a chain');
    });
});
