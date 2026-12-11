import { Locale } from '@dimensiondev/enums';

import en from '#/app/wrapped-2026/messages/en.json' with { type: 'json' };
import es from '#/app/wrapped-2026/messages/es.json' with { type: 'json' };
import ja from '#/app/wrapped-2026/messages/ja.json' with { type: 'json' };
import ko from '#/app/wrapped-2026/messages/ko.json' with { type: 'json' };
import zhHans from '#/app/wrapped-2026/messages/zh-Hans.json' with { type: 'json' };
import zhHant from '#/app/wrapped-2026/messages/zh-Hant.json' with { type: 'json' };

export const messages = {
    [Locale.en]: en,
    [Locale.es]: es,
    [Locale.ja]: ja,
    [Locale.ko]: ko,
    [Locale.zhHans]: zhHans,
    [Locale.zhHant]: zhHant,
};
