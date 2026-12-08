import { describe, expect, it } from 'vitest';

import { resolveNoticeLocale } from '#/app/firefly-is-back/locale.js';
import { messages } from '#/app/firefly-is-back/messages/index.js';

function keysOf(value: object, prefix = ''): string[] {
    return Object.entries(value).flatMap(([key, child]) =>
        typeof child === 'object' ? keysOf(child, `${prefix}${key}.`) : [`${prefix}${key}`],
    );
}

describe('resolveNoticeLocale', () => {
    it.each([
        [undefined, 'en'],
        ['', 'en'],
        ['ja', 'en'],
        ['en', 'en'],
        ['zh-Hans', 'zh-Hans'],
        ['zh-Hant', 'zh-Hant'],
    ])('resolves cookie %j to %s', (cookie, expected) => {
        expect(resolveNoticeLocale(cookie)).toBe(expected);
    });
});

it('has the same message keys in every language', () => {
    const expected = keysOf(messages.en).sort();
    for (const localized of Object.values(messages)) expect(keysOf(localized).sort()).toEqual(expected);
});

it('has no Chinese in the English notice', () => {
    expect(JSON.stringify(messages.en)).not.toMatch(/\p{Script=Han}/u);
});
