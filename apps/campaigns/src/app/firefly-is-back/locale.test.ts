import { Locale } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { resolveAppLocale, resolveNoticeLocale } from '#/app/firefly-is-back/locale.js';
import { messages } from '#/app/firefly-is-back/messages/index.js';

function keysOf(value: object, prefix = ''): string[] {
    return Object.entries(value).flatMap(([key, child]) =>
        typeof child === 'object' ? keysOf(child, `${prefix}${key}.`) : [`${prefix}${key}`],
    );
}

describe('resolveNoticeLocale', () => {
    it.each([
        [[undefined, undefined, undefined], Locale.en],
        [['fr', '', undefined], Locale.en],
        [[undefined, undefined, 'ko'], Locale.ko],
        [[undefined, 'ja', 'zh-Hans'], Locale.ja],
        [['en', 'ja', 'zh-Hans'], Locale.en],
        [['fr', undefined, 'es'], Locale.es],
    ])('resolves cookies %j to %s', (cookies, expected) => {
        expect(resolveNoticeLocale(cookies)).toBe(expected);
    });
});

describe('resolveAppLocale', () => {
    it.each([
        ['en', Locale.en],
        ['es_ES', Locale.es],
        ['ja', Locale.ja],
        ['ko-KR', Locale.ko],
        ['zh', Locale.zhHans],
        ['zh_cn', Locale.zhHans],
        ['zh-Hans-HK', Locale.zhHans],
        ['zh_TW', Locale.zhHant],
        ['zh-Hant', Locale.zhHant],
        ['fr', Locale.en],
    ])('resolves app language %s to %s', (language, expected) => {
        expect(resolveAppLocale(language)).toBe(expected);
    });
});

it('has the same message keys in every language', () => {
    const expected = keysOf(messages.en).sort();
    for (const locale of Object.values(Locale)) expect(keysOf(messages[locale]).sort()).toEqual(expected);
});

it('has no Chinese in the English notice', () => {
    expect(JSON.stringify(messages.en)).not.toMatch(/\p{Script=Han}/u);
});
