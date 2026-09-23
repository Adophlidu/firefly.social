import type { Locale } from '@dimensiondev/enums';
import type { I18n, Messages } from '@lingui/core';

import { createI18nInstance } from '#/createI18nInstance.js';

/** One instance per locale from statically imported catalogs; for server code, where bundle size doesn't matter. */
export function createI18nInstances(catalogs: Record<Locale, Messages>): Record<Locale, I18n> {
    return Object.fromEntries(
        Object.entries(catalogs).map(([locale, messages]) => [locale, createI18nInstance(locale as Locale, messages)]),
    ) as Record<Locale, I18n>;
}
