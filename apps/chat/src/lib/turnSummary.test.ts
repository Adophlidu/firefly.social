import type { EveMessage } from 'eve/client';
import { describe, expect, it } from 'vitest';

import { extractAssistantSummary, shouldNotifyOnTurnEnd } from '#/lib/turnSummary.js';

function assistant(parts: EveMessage['parts']): EveMessage {
    return { id: 'm1', role: 'assistant', parts, metadata: { status: 'complete' } };
}

describe('extractAssistantSummary', () => {
    it('joins text parts and collapses whitespace', () => {
        const message = assistant([
            { type: 'text', text: 'Hello   there.\n\n' },
            { type: 'text', text: 'How can I help?' },
        ]);

        expect(extractAssistantSummary(message)).toBe('Hello there. How can I help?');
    });

    it('strips markdown so toast previews stay plain text', () => {
        const message = assistant([
            {
                type: 'text',
                text: '**mask 图片** is a *bold* [link](https://example.com) with `code`.',
            },
        ]);

        expect(extractAssistantSummary(message)).toBe('mask 图片 is a bold link with code.');
    });

    it('ignores non-text parts', () => {
        const message = assistant([
            { type: 'step-start' },
            { type: 'text', text: 'Done.' },
            { type: 'file', mediaType: 'image/png', url: 'blob:x' },
        ]);

        expect(extractAssistantSummary(message)).toBe('Done.');
    });

    it('clamps long output and appends an ellipsis', () => {
        const long = 'a'.repeat(200);
        const summary = extractAssistantSummary(assistant([{ type: 'text', text: long }]));

        expect(summary).toHaveLength(141);
        expect(summary.endsWith('…')).toBe(true);
    });

    it('returns an empty string for tool-only or user messages', () => {
        expect(extractAssistantSummary(assistant([{ type: 'step-start' }]))).toBe('');
        expect(extractAssistantSummary({ id: 'u1', role: 'user', parts: [{ type: 'text', text: 'hi' }] })).toBe('');
        expect(extractAssistantSummary(undefined)).toBe('');
    });
});

describe('shouldNotifyOnTurnEnd', () => {
    it('fires only on an armed busy→idle transition', () => {
        expect(shouldNotifyOnTurnEnd(true, true, false)).toBe(true);
        expect(shouldNotifyOnTurnEnd(false, true, false)).toBe(false);
        expect(shouldNotifyOnTurnEnd(true, false, false)).toBe(false);
        expect(shouldNotifyOnTurnEnd(true, true, true)).toBe(false);
    });
});
