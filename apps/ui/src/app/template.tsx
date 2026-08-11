import { i18n as i18nCore } from '@lingui/core';
import { setI18n } from '@lingui/react/server';
import type { ReactNode } from 'react';

import { createI18n } from '#/i18n.js';
import { messages } from '#/locales/en/messages.js';

/**
 * Template re-renders on every navigation (unlike layout, which persists), so
 * this runs setI18n() for every RSC request — needed for <Trans>/t used
 * directly inside Server Components (e.g. non-'use client' packages/ui
 * components), which LinguiProvider's client-side I18nProvider doesn't cover.
 */
export default function I18nTemplate({ children }: { children: ReactNode }) {
    // Two resolved copies of @lingui/core's I18n class (peer-dep hash split across
    // this app's dependency graph) are structurally identical but nominally distinct
    // at the type level because of the class's private fields — same double-cast
    // apps/web's i18n/core.ts uses for the same reason.
    setI18n(createI18n() as unknown as Parameters<typeof setI18n>[0]);
    // Also activate the global @lingui/core singleton so that core macros (t`...`
    // from @lingui/core/macro, which compile to i18nCore._()) resolve during SSR —
    // setI18n() above only covers <Trans>/@lingui/react. This app is English-only
    // (see i18n.ts), so activating the same locale on every request is a no-op race.
    i18nCore.loadAndActivate({ locale: 'en', locales: ['en'], messages });
    return children;
}
