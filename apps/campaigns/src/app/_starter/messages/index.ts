import en from '#/app/_starter/messages/en.json' with { type: 'json' };
import zhHans from '#/app/_starter/messages/zh-Hans.json' with { type: 'json' };
import zhHant from '#/app/_starter/messages/zh-Hant.json' with { type: 'json' };

export const messages = { en, 'zh-Hans': zhHans, 'zh-Hant': zhHant };
