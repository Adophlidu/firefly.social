import type { Locale } from '@dimensiondev/enums';
import type { I18n, Messages } from '@lingui/core';

import { createI18nInstance } from '#/createI18nInstance.js';

export type CatalogLoaders = Record<Locale, () => Promise<{ messages: Messages }>>;

/**
 * Returns a memoized `locale => Promise<I18n>` over lazily imported catalogs. Each app
 * passes its own `import('#/locales/<locale>/messages.js')` loaders: static specifiers
 * keep every catalog in its own chunk, so a client bundle ships only the active locale.
 * The promise is stable per locale, so it is safe to pass to React's `use()`.
 */
export function createCatalogLoader(loaders: CatalogLoaders): (locale: Locale) => Promise<I18n> {
    const instances = new Map<Locale, Promise<I18n>>();

    return (locale) => {
        const cached = instances.get(locale);
        if (cached) return cached;
        const instance = loaders[locale]().then((catalog) => createI18nInstance(locale, catalog.messages));
        instances.set(locale, instance);
        return instance;
    };
}
