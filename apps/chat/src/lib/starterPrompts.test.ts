import type { MessageDescriptor } from '@lingui/core';
import { describe, expect, it } from 'vitest';

import { DEFAULT_STARTER_PROMPTS } from '#/lib/defaultStarterPrompts.js';
import { localizeStarterPrompts, parseStarterPrompts } from '#/lib/starterPrompts.js';

const i18n = { _: (descriptor: MessageDescriptor) => `[${descriptor.message}]` };

describe('localizeStarterPrompts', () => {
    it('localizes every field of the built-in list', () => {
        const prompts = localizeStarterPrompts(DEFAULT_STARTER_PROMPTS, i18n);
        expect(prompts.length).toBeGreaterThan(0);
        for (const prompt of prompts) {
            expect(prompt.title).toMatch(/^\[.+\]$/);
            expect(prompt.description).toMatch(/^\[.+\]$/);
            expect(prompt.prompt).toMatch(/^\[.+\]$/);
        }
    });

    it('keeps built-in ids unique', () => {
        expect(new Set(DEFAULT_STARTER_PROMPTS.map((prompt) => prompt.id)).size).toBe(DEFAULT_STARTER_PROMPTS.length);
    });
});

describe('parseStarterPrompts', () => {
    const valid = { id: 'a', icon: 'market', title: 'T', description: 'D', prompt: 'P' };

    it('keeps well-formed entries and drops the rest', () => {
        expect(
            parseStarterPrompts({ prompts: [valid, { ...valid, prompt: '' }, { ...valid, icon: 1 }, null] }),
        ).toEqual([valid]);
    });

    it('returns an empty list for a malformed body', () => {
        expect(parseStarterPrompts(null)).toEqual([]);
        expect(parseStarterPrompts({ prompts: 'nope' })).toEqual([]);
    });
});
