import type { Locale } from '@dimensiondev/enums';
import { type I18n, type Messages, setupI18n } from '@lingui/core';

/**
 * Builds the instance for one locale. `locales` is that locale alone: it is the Intl
 * fallback chain, and passing all six would make number/date/plural formatting always
 * resolve the first entry ('en').
 */
export function createI18nInstance(locale: Locale, messages: Messages): I18n {
    return setupI18n({
        locale,
        locales: [locale],
        messages: { [locale]: messages },
    });
}
