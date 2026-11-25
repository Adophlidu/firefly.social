import type { MessageDescriptor } from '@lingui/core';
import { describe, expect, it } from 'vitest';

import { DEFAULT_STARTER_PROMPTS } from '#/lib/defaultStarterPrompts.js';
import { isStarterPromptIconName } from '#/lib/starterPromptIcons.js';
import {
    getStarterPromptsRotationTtl,
    localizeStarterPrompts,
    parseStarterPrompts,
    pickStarterPromptPage,
    rotateStarterPrompts,
    STARTER_PROMPTS_ROTATION_MS,
} from '#/lib/starterPrompts.js';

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

    it('gives every built-in prompt an icon the client can draw', () => {
        for (const prompt of DEFAULT_STARTER_PROMPTS) {
            expect(isStarterPromptIconName(prompt.icon)).toBe(true);
        }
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

describe('rotateStarterPrompts', () => {
    const items = Array.from({ length: 30 }, (_, index) => index);
    const windowStart = 1_000 * STARTER_PROMPTS_ROTATION_MS;

    it('keeps the same order within one 10-minute window', () => {
        expect(rotateStarterPrompts(items, windowStart, 9)).toEqual(
            rotateStarterPrompts(items, windowStart + STARTER_PROMPTS_ROTATION_MS - 1, 9),
        );
    });

    it('changes the order in the next window', () => {
        expect(rotateStarterPrompts(items, windowStart)).not.toEqual(
            rotateStarterPrompts(items, windowStart + STARTER_PROMPTS_ROTATION_MS),
        );
    });

    it('returns distinct items from the pool without mutating it', () => {
        const picked = rotateStarterPrompts(items, windowStart, 9);
        expect(picked).toHaveLength(9);
        expect(new Set(picked).size).toBe(9);
        expect(picked.every((item) => items.includes(item))).toBe(true);
        expect(items).toEqual(Array.from({ length: 30 }, (_, index) => index));
    });
});

describe('getStarterPromptsRotationTtl', () => {
    it('counts the seconds left in the window', () => {
        const windowStart = 5 * STARTER_PROMPTS_ROTATION_MS;
        expect(getStarterPromptsRotationTtl(windowStart)).toBe(600);
        expect(getStarterPromptsRotationTtl(windowStart + 9 * 60 * 1000 + 30_500)).toBe(30);
        expect(getStarterPromptsRotationTtl(windowStart + STARTER_PROMPTS_ROTATION_MS - 1)).toBe(1);
    });
});

describe('pickStarterPromptPage', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];

    it('returns everything when it fits one page', () => {
        expect(pickStarterPromptPage(items, 3, 5)).toEqual(items);
        expect(pickStarterPromptPage([], 0, 2)).toEqual([]);
    });

    it('walks the list page by page and wraps around', () => {
        expect(pickStarterPromptPage(items, 0, 2)).toEqual(['a', 'b']);
        expect(pickStarterPromptPage(items, 1, 2)).toEqual(['c', 'd']);
        expect(pickStarterPromptPage(items, 2, 2)).toEqual(['e', 'a']);
        expect(pickStarterPromptPage(items, 3, 2)).toEqual(['b', 'c']);
    });
});
