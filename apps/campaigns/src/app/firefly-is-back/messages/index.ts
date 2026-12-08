import { Locale } from '@dimensiondev/enums';

import en from '#/app/firefly-is-back/messages/en.json' with { type: 'json' };
import es from '#/app/firefly-is-back/messages/es.json' with { type: 'json' };
import ja from '#/app/firefly-is-back/messages/ja.json' with { type: 'json' };
import ko from '#/app/firefly-is-back/messages/ko.json' with { type: 'json' };
import zhHans from '#/app/firefly-is-back/messages/zh-Hans.json' with { type: 'json' };
import zhHant from '#/app/firefly-is-back/messages/zh-Hant.json' with { type: 'json' };

export const messages = {
    [Locale.en]: en,
    [Locale.es]: es,
    [Locale.ja]: ja,
    [Locale.ko]: ko,
    [Locale.zhHans]: zhHans,
    [Locale.zhHant]: zhHant,
};
