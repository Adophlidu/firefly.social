import type { ChatMessage, ChatToolPart } from '#/chatToolTypes.js';
import { describe, expect, it } from 'vitest';

import {
    formatStreamErrorDetail,
    hasVisibleContent,
    hasVisibleText,
    isComposerSendBlocked,
    resolveStreamFailure,
    resolveThinkingActivity,
    resolveThinkingPlacement,
    shouldShowThinking,
} from '#/turnActivity.js';

function assistant(
    parts: ChatMessage['parts'],
    status: NonNullable<ChatMessage['metadata']>['status'] = 'streaming',
): ChatMessage {
    return { id: 'a1', role: 'assistant', metadata: { status }, parts };
}

function user(id: string, text: string, queued = false): ChatMessage {
    return {
        id,
        role: 'user',
        parts: [{ type: 'text', text }],
        metadata: queued ? { queued: true, status: 'submitted' } : undefined,
    };
}

function tool(state: ChatToolPart['state']): ChatToolPart {
    if (state === 'input-streaming') {
        return { type: 'dynamic-tool', toolCallId: 'call-1', toolName: 'web_search', state, input: undefined };
    }
    if (state === 'input-available') {
        return { type: 'dynamic-tool', toolCallId: 'call-1', toolName: 'web_search', state, input: {} };
    }
    return {
        type: 'dynamic-tool',
        toolCallId: 'call-1',
        toolName: 'web_search',
        state: 'output-available',
        input: {},
        output: { ok: true },
    };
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

    it('hides while a tool is still running or reasoning / text is already on screen', () => {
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

    it('shows again after tools settle, until the next step starts', () => {
        expect(shouldShowThinking('streaming', assistant([tool('output-available')]))).toBe(true);
        expect(
            shouldShowThinking(
                'streaming',
                assistant([tool('output-available'), { ...tool('output-available'), toolCallId: 'call-2' }]),
            ),
        ).toBe(true);
        expect(
            shouldShowThinking(
                'streaming',
                assistant([tool('output-available'), { type: 'reasoning', state: 'streaming', text: '' }]),
            ),
        ).toBe(true);
        expect(
            shouldShowThinking(
                'streaming',
                assistant([tool('output-available'), { type: 'text', state: 'done', text: 'Here is the answer.' }]),
            ),
        ).toBe(false);
    });

    it('hides when the store is idle or in error', () => {
        expect(shouldShowThinking('ready', assistant([tool('output-available')], 'complete'))).toBe(false);
        expect(shouldShowThinking('ready', assistant([tool('output-available')]))).toBe(false);
        expect(shouldShowThinking('error', assistant([tool('output-available')]))).toBe(false);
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
        expect(
            resolveThinkingActivity('streaming', assistant([{ type: 'reasoning', state: 'streaming', text: '' }])),
        ).toEqual({ kind: 'thinking' });
        expect(
            resolveThinkingActivity('streaming', assistant([{ type: 'text', state: 'streaming', text: '' }])),
        ).toEqual({ kind: 'thinking' });
    });

    it('hides once the assistant has visible content, except the gap after tools settle', () => {
        expect(resolveThinkingActivity('streaming', assistant([tool('input-available')]))).toBe(null);
        expect(resolveThinkingActivity('streaming', assistant([tool('output-available')]))).toEqual({
            kind: 'thinking',
        });
        expect(
            resolveThinkingActivity(
                'streaming',
                assistant([tool('output-available'), { ...tool('output-available'), toolCallId: 'call-2' }]),
            ),
        ).toEqual({ kind: 'thinking' });
        expect(
            resolveThinkingActivity('streaming', assistant([{ type: 'text', state: 'streaming', text: 'Hello' }])),
        ).toBe(null);
        expect(
            resolveThinkingActivity(
                'streaming',
                assistant([{ type: 'reasoning', state: 'streaming', text: 'Considering options' }]),
            ),
        ).toBe(null);
        expect(
            resolveThinkingActivity(
                'streaming',
                assistant([tool('output-available'), { type: 'text', state: 'done', text: 'Here is the answer.' }]),
            ),
        ).toBe(null);
    });

    it('hides when the assistant message itself has already completed', () => {
        expect(resolveThinkingActivity('streaming', assistant([tool('output-available')], 'complete'))).toBe(null);
    });
});

describe('resolveThinkingPlacement', () => {
    it('pins the indicator after the generating user, not after queued follow-ups', () => {
        expect(
            resolveThinkingPlacement('submitted', [user('u1', 'What is ETH doing?'), user('u2', 'And BTC?', true)]),
        ).toEqual({ activity: { kind: 'starting' }, afterIndex: 0 });
        expect(
            resolveThinkingPlacement('streaming', [
                user('u1', 'What is ETH doing?'),
                assistant([{ type: 'step-start' }]),
                user('u2', 'And BTC?', true),
                user('u3', 'Also SOL.', true),
            ]),
        ).toEqual({ activity: { kind: 'thinking' }, afterIndex: 0 });
    });

    it('keeps consecutive waiting users without an indicator until the earlier turn settles', () => {
        expect(
            resolveThinkingPlacement('submitted', [
                user('u1', 'What is ETH doing?'),
                user('u2', 'And BTC?'),
                user('u3', 'Also SOL.'),
            ]),
        ).toEqual({ activity: { kind: 'starting' }, afterIndex: 0 });
        expect(
            resolveThinkingPlacement('submitted', [
                user('u1', 'What is ETH doing?'),
                assistant([{ type: 'text', state: 'done', text: 'ETH is up.' }], 'complete'),
                user('u2', 'And BTC?'),
                user('u3', 'Also SOL.', true),
            ]),
        ).toEqual({ activity: { kind: 'starting' }, afterIndex: 2 });
    });

    it('does not show thinking for a live turn that already has visible content, even with queued follow-ups', () => {
        expect(
            resolveThinkingPlacement('streaming', [
                user('u1', 'What is ETH doing?'),
                assistant([{ type: 'text', state: 'streaming', text: 'ETH is currently' }]),
                user('u2', 'And BTC?', true),
            ]),
        ).toBe(null);
    });

    it('pins after the live assistant when waiting between tool rounds, before queued follow-ups', () => {
        expect(
            resolveThinkingPlacement('streaming', [
                user('u1', 'What is ETH doing?'),
                assistant([tool('output-available')]),
                user('u2', 'And BTC?', true),
            ]),
        ).toEqual({ activity: { kind: 'thinking' }, afterIndex: 1 });
    });
});

describe('resolveStreamFailure', () => {
    it('prefers a real error once the turn is no longer in flight', () => {
        expect(resolveStreamFailure('error', new Error('boom'), assistant([tool('output-available')]))).toEqual({
            kind: 'error',
            detail: 'boom',
        });
    });

    it('carries the error code so the notice can tell model failures apart', () => {
        const error = new Error('Type validation failed');
        error.name = 'MODEL_CALL_FAILED';
        expect(resolveStreamFailure('ready', error, undefined)).toEqual({
            kind: 'error',
            detail: 'MODEL_CALL_FAILED: Type validation failed',
            code: 'MODEL_CALL_FAILED',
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

    it('does not flag a turn that is waiting on an approval or authorization card', () => {
        const approval: ChatToolPart = {
            type: 'dynamic-tool',
            toolCallId: 'call-1',
            toolName: 'okx_place_order',
            state: 'approval-requested',
            input: {},
        };
        expect(resolveStreamFailure('ready', undefined, assistant([approval]))).toBe(null);
        expect(
            resolveStreamFailure(
                'ready',
                undefined,
                assistant([
                    tool('output-available'),
                    { type: 'authorization', name: 'okx_cex', displayName: 'OKX', description: '', state: 'required' },
                ]),
            ),
        ).toBe(null);
        expect(
            resolveStreamFailure(
                'ready',
                undefined,
                assistant([{ type: 'authorization', displayName: 'OKX', description: '', state: 'declined' }]),
            ),
        ).toEqual({ kind: 'interrupted' });
    });
});

describe('isComposerSendBlocked', () => {
    it('blocks while the agent is submitting, streaming, or resuming', () => {
        expect(isComposerSendBlocked('submitted', undefined)).toBe(true);
        expect(isComposerSendBlocked('streaming', assistant([{ type: 'step-start' }]))).toBe(true);
        expect(isComposerSendBlocked('ready', undefined, true)).toBe(true);
    });

    it('blocks when the last assistant row is still live after the store goes idle', () => {
        expect(isComposerSendBlocked('ready', assistant([tool('output-available')]))).toBe(true);
        expect(isComposerSendBlocked('error', assistant([tool('output-available')]))).toBe(true);
    });

    it('unblocks after the user stops that live row, or the turn settles', () => {
        expect(isComposerSendBlocked('ready', assistant([tool('output-available')]), false, 'a1')).toBe(false);
        expect(isComposerSendBlocked('ready', assistant([tool('output-available')], 'complete'))).toBe(false);
        expect(isComposerSendBlocked('ready', { id: 'u1', role: 'user', parts: [] })).toBe(false);
    });
});

describe('formatStreamErrorDetail', () => {
    it('includes the HTTP status and body when the error carries them', () => {
        const error = Object.assign(new Error('upstream timeout'), { status: 502, body: 'upstream timeout' });
        expect(formatStreamErrorDetail(error)).toBe('HTTP 502: upstream timeout');
    });

    it('keeps a named code from session.failed', () => {
        const error = new Error('rate limited');
        error.name = 'rate_limited';
        expect(formatStreamErrorDetail(error)).toBe('rate_limited: rate limited');
    });
});
