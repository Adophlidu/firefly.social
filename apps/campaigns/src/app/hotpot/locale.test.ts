import { Locale } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { resolveHotpotLocale } from '#/app/hotpot/locale.js';
import { messages } from '#/app/hotpot/messages/index.js';

function keysOf(value: object, prefix = ''): string[] {
    return Object.entries(value).flatMap(([key, child]) =>
        typeof child === 'object' ? keysOf(child, `${prefix}${key}.`) : [`${prefix}${key}`],
    );
}

describe('resolveHotpotLocale', () => {
    it.each([
        [['ja', 'zh-Hans'], 'en-US', Locale.ja],
        [[undefined, 'zh-Hant'], 'en-US', Locale.zhHant],
        [[undefined, undefined], 'ko-KR,ko;q=0.9,en;q=0.8', Locale.ko],
        [[undefined, undefined], 'zh-SG', Locale.zhHans],
        [[undefined, undefined], 'zh-HK', Locale.zhHant],
        [[undefined, undefined], 'fr-FR,es;q=0.5', Locale.es],
        [[undefined, undefined], null, Locale.en],
    ])('resolves cookies %j and Accept-Language %j to %s', (cookies, acceptLanguage, expected) => {
        expect(resolveHotpotLocale(cookies, acceptLanguage)).toBe(expected);
    });
});

it('has the same message keys in every language', () => {
    const expected = keysOf(messages.en).sort();
    for (const locale of Object.values(Locale)) expect(keysOf(messages[locale]).sort()).toEqual(expected);
});
