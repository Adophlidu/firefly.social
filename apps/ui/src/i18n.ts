import { setupI18n } from '@lingui/core';

/**
 * English-only, catalog-free i18n instance (see #9745 — this catalog shares
 * apps/web's message catalog for extraction, but doesn't compile/load it here).
 * <Trans>/t macros always compile with the source text baked in as the
 * fallback, so an empty messages table renders correctly.
 */
export function createI18n() {
    return setupI18n({ locale: 'en', locales: ['en'], messages: { en: {} } });
}
