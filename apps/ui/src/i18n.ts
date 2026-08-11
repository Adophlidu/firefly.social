import { setupI18n } from '@lingui/core';

import { messages } from '#/locales/en/messages.js';

/**
 * English-only i18n instance, compiled from packages/ui/src only (see
 * lingui.config.js — apps/web's catalog stays the single source of truth
 * for real translations, this one just lets <Trans>/t interpolation work
 * correctly for this dev-only catalog).
 */
export function createI18n() {
    return setupI18n({ locale: 'en', locales: ['en'], messages: { en: messages } });
}
