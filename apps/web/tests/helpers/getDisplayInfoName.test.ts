import { describe, expect, test } from 'vitest';

import { getDisplayInfoName } from '#/helpers/getDisplayInfoName.js';
import type { FireflyDisplayInfo } from '#/providers/types/Firefly.js';

function createDisplayInfo(overrides: Partial<FireflyDisplayInfo> = {}): FireflyDisplayInfo {
    return {
        id: null,
        handle: null,
        name: null,
        avatar: null,
        type: null,
        socialId: null,
        walletAddress: null,
        ...overrides,
    };
}

describe('getDisplayInfoName', () => {
    test('prefers name over a numeric handle', () => {
        expect(getDisplayInfoName(createDisplayInfo({ handle: '1645438155', name: 'mismir' }))).toBe('mismir');
    });

    test('falls back to handle when name is empty', () => {
        expect(getDisplayInfoName(createDisplayInfo({ handle: 'vitalik.eth', name: '' }))).toBe('vitalik.eth');
    });

    test('returns undefined when neither is set', () => {
        expect(getDisplayInfoName(createDisplayInfo())).toBeUndefined();
        expect(getDisplayInfoName(undefined)).toBeUndefined();
        expect(getDisplayInfoName(null)).toBeUndefined();
    });
});
