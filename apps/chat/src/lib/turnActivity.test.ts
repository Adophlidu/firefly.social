import { ClientError, type EveDynamicToolPart, type EveMessage } from 'eve/client';
import { describe, expect, it } from 'vitest';

import {
    formatStreamErrorDetail,
    hasActiveProgress,
    hasVisibleContent,
    hasVisibleText,
    resolveStreamFailure,
    resolveThinkingActivity,
    shouldShowThinking,
} from '#/lib/turnActivity.js';

function assistant(
    parts: EveMessage['parts'],
    status: NonNullable<EveMessage['metadata']>['status'] = 'streaming',
): EveMessage {
    return { id: 'a1', role: 'assistant', metadata: { status }, parts };
}

function tool(state: EveDynamicToolPart['state']): EveDynamicToolPart {
    if (state === 'input-streaming') {
        return { type: 'dynamic-tool', toolCallId: 'call-1', toolName: 'web_search', state, input: undefined };
    }
    if (state === 'input-available') {
        return { type: 'dynamic-tool', toolCallId: 'call-1', toolName: 'web_search', state, input: {} };
    }
    if (state === 'output-available') {
        return {
            type: 'dynamic-tool',
            toolCallId: 'call-1',
            toolName: 'web_search',
            state,
            input: {},
            output: { ok: true },
        };
    }
    throw new Error(`unused tool state ${state}`);
}

describe('hasVisibleText', () => {
    it('rejects empty and whitespace-only copy', () => {
        expect(hasVisibleText('')).toBe(false);
        expect(hasVisibleText('\n')).toBe(false);
        expect(hasVisibleText('  \n\t')).toBe(false);
        expect(hasVisibleText('Hello')).toBe(true);
    });
});

describe('hasVisibleContent', () => {
    it('ignores whitespace-only text parts', () => {
        expect(hasVisibleContent(assistant([{ type: 'text', state: 'done', text: '\n' }]))).toBe(false);
        expect(hasVisibleContent(assistant([{ type: 'text', state: 'done', text: 'Hi' }]))).toBe(true);
    });
});

describe('shouldShowThinking', () => {
    it('shows while the turn is submitted, before any stream event', () => {
        expect(shouldShowThinking('submitted', undefined)).toBe(true);
    });

    it('shows while streaming if the assistant row is still empty', () => {
        expect(shouldShowThinking('streaming', assistant([{ type: 'step-start' }]))).toBe(true);
        expect(shouldShowThinking('streaming', { id: 'u1', role: 'user', parts: [] })).toBe(true);
    });

    it('hides once a tool is in flight or tokens are arriving', () => {
        expect(shouldShowThinking('streaming', assistant([tool('input-available')]))).toBe(false);
        expect(shouldShowThinking('streaming', assistant([{ type: 'text', state: 'streaming', text: 'Hello' }]))).toBe(
            false,
        );
        expect(
            shouldShowThinking(
                'streaming',
                assistant([{ type: 'reasoning', state: 'streaming', text: 'Considering options' }]),
            ),
        ).toBe(false);
    });

    it('shows again after tools settle and the model has not started the next part', () => {
        expect(shouldShowThinking('streaming', assistant([tool('output-available')]))).toBe(true);
        expect(
            shouldShowThinking(
                'streaming',
                assistant([tool('output-available'), { type: 'reasoning', state: 'streaming', text: '' }]),
            ),
        ).toBe(false);
        expect(
            shouldShowThinking(
                'streaming',
                assistant([tool('output-available'), { type: 'text', state: 'streaming', text: '' }]),
            ),
        ).toBe(false);
    });

    it('hides when the store is idle or in error', () => {
        expect(shouldShowThinking('ready', assistant([tool('output-available')], 'complete'))).toBe(false);
        expect(shouldShowThinking('error', assistant([tool('output-available')]))).toBe(false);
    });

    it('hides after the written reply is done, even while the store is still streaming', () => {
        expect(
            shouldShowThinking(
                'streaming',
                assistant([tool('output-available'), { type: 'text', state: 'done', text: 'Done.' }]),
            ),
        ).toBe(false);
    });
});

describe('resolveThinkingActivity', () => {
    it('labels the pre-stream wait as starting', () => {
        expect(resolveThinkingActivity('submitted', undefined)).toEqual({ kind: 'starting' });
    });

    it('labels an empty assistant stream as thinking', () => {
        expect(resolveThinkingActivity('streaming', assistant([{ type: 'step-start' }]))).toEqual({
            kind: 'thinking',
        });
    });

    it('hides while a tool is in flight or tokens are arriving', () => {
        expect(resolveThinkingActivity('streaming', assistant([tool('input-available')]))).toBe(null);
        expect(
            resolveThinkingActivity('streaming', assistant([{ type: 'text', state: 'streaming', text: 'Hello' }])),
        ).toBe(null);
    });

    it('labels settled tools as thinking while waiting for the next part', () => {
        expect(resolveThinkingActivity('streaming', assistant([tool('output-available')]))).toEqual({
            kind: 'thinking',
        });
        expect(
            resolveThinkingActivity(
                'streaming',
                assistant([tool('output-available'), { ...tool('output-available'), toolCallId: 'call-2' }]),
            ),
        ).toEqual({ kind: 'thinking' });
    });

    it('hides as soon as a reasoning or text stream starts, even before the first token', () => {
        expect(
            resolveThinkingActivity(
                'streaming',
                assistant([tool('output-available'), { type: 'reasoning', state: 'streaming', text: '' }]),
            ),
        ).toBe(null);
        expect(
            resolveThinkingActivity(
                'streaming',
                assistant([tool('output-available'), { type: 'text', state: 'streaming', text: '' }]),
            ),
        ).toBe(null);
    });

    it('hides once the reply after the last tool has finished, even if the store is still streaming', () => {
        expect(
            resolveThinkingActivity(
                'streaming',
                assistant([
                    tool('output-available'),
                    { ...tool('output-available'), toolCallId: 'call-2' },
                    { type: 'text', state: 'done', text: 'Here is what I found.' },
                ]),
            ),
        ).toBe(null);
        expect(
            resolveThinkingActivity(
                'streaming',
                assistant([tool('output-available'), { type: 'reasoning', state: 'done', text: 'Looked it up.' }]),
            ),
        ).toBe(null);
    });

    it('hides when the assistant message itself has already completed', () => {
        expect(resolveThinkingActivity('streaming', assistant([tool('output-available')], 'complete'))).toBe(null);
    });
});

describe('hasActiveProgress', () => {
    it('treats a required authorization as in-progress', () => {
        expect(
            hasActiveProgress(
                assistant([
                    {
                        type: 'authorization',
                        state: 'required',
                        description: 'Sign in',
                        displayName: 'GitHub',
                        name: 'github',
                        stepIndex: 0,
                        turnId: 'turn-1',
                    },
                ]),
            ),
        ).toBe(true);
    });
});

describe('resolveStreamFailure', () => {
    it('prefers a real error once the turn is no longer in flight', () => {
        expect(resolveStreamFailure('error', new Error('boom'), assistant([tool('output-available')]))).toEqual({
            kind: 'error',
            detail: 'boom',
        });
    });

    it('ignores errors while the live turn is still running', () => {
        expect(resolveStreamFailure('streaming', new Error('stale'), assistant([tool('output-available')]))).toBe(null);
        expect(resolveStreamFailure('submitted', new Error('stale'), undefined)).toBe(null);
    });

    it('flags a silent drop when the assistant message never settled', () => {
        expect(resolveStreamFailure('ready', undefined, assistant([tool('output-available')]))).toEqual({
            kind: 'interrupted',
        });
        expect(resolveStreamFailure('ready', undefined, assistant([tool('output-available')], 'complete'))).toBe(null);
    });
});

describe('formatStreamErrorDetail', () => {
    it('includes the HTTP status and body for ClientError', () => {
        expect(formatStreamErrorDetail(new ClientError(502, 'upstream timeout'))).toBe('HTTP 502: upstream timeout');
    });

    it('keeps a named code from session.failed', () => {
        const error = new Error('rate limited');
        error.name = 'rate_limited';
        expect(formatStreamErrorDetail(error)).toBe('rate_limited: rate limited');
    });
});
