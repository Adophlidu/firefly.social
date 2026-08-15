import { Locale } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { getDayjsLocaleName, localeToDayjsLocale } from '../dayjsLocale';

describe('getDayjsLocaleName', () => {
    test('maps known locales to their dayjs locale name', () => {
        expect(getDayjsLocaleName(Locale.en)).toBe('en');
        expect(getDayjsLocaleName(Locale.zhHans)).toBe('zh-cn');
        expect(getDayjsLocaleName(Locale.zhHant)).toBe('zh-tw');
    });

    test('falls back to en for unknown locales', () => {
        expect(getDayjsLocaleName('unknown' as Locale)).toBe(localeToDayjsLocale[Locale.en]);
    });
});
