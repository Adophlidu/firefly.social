'use client';

import { i18n as i18nCore } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { type PropsWithChildren, useState } from 'react';

import { createI18n } from '#/i18n.js';
import { messages } from '#/locales/en/messages.js';

export function LinguiProvider({ children }: PropsWithChildren) {
    const [i18n] = useState(createI18n);
    // Client components SSR in Next's [app-ssr] bundle — a separate @lingui/core
    // singleton from the [app-rsc] bundle template.tsx activates. Without this,
    // core macros (t`...`) inside client components throw/fall back to raw IDs
    // during SSR. Must run per-render (not module scope) to land in the right
    // bundle's singleton — same pattern as apps/web's LinguiClientProvider.
    i18nCore.loadAndActivate({ locale: 'en', locales: ['en'], messages });
    return <I18nProvider i18n={i18n}>{children}</I18nProvider>;
}
