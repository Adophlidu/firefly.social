import { describe, expect, test } from 'vitest';

import { hasFireflyAccount } from '#/helpers/hasFireflyAccount.js';
import type { FireflyConnection } from '#/providers/types/Firefly.js';

function connection(overrides: Partial<FireflyConnection>): FireflyConnection {
    return {
        account_id: { high: 0, low: 1 },
        id: 'firefly',
        name: 'firefly',
        platform: 'firefly',
        connected: true,
        uid: 'uid-1',
        ...overrides,
    };
}

describe('hasFireflyAccount', () => {
    test('a display name is enough', () => {
        expect(hasFireflyAccount([connection({ displayName: 'dudu', avatar: 'https://cdn/a.png' })])).toBe(true);
        expect(hasFireflyAccount([connection({ displayName: 'dudu' })])).toBe(true);
    });

    test('an avatar alone is an unfinished signup', () => {
        expect(hasFireflyAccount([connection({ avatar: 'https://cdn/a.png' })])).toBe(false);
    });

    test('ignores connections that are not connected or carry no uid', () => {
        expect(
            hasFireflyAccount([
                connection({ connected: false, displayName: 'dudu', avatar: 'https://cdn/a.png' }),
                connection({ uid: undefined, displayName: 'dudu', avatar: 'https://cdn/a.png' }),
            ]),
        ).toBe(false);
        expect(hasFireflyAccount([])).toBe(false);
    });
});
