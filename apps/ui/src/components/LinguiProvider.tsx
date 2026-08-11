'use client';

import { I18nProvider } from '@lingui/react';
import { type PropsWithChildren, useState } from 'react';

import { createI18n } from '#/i18n.js';

export function LinguiProvider({ children }: PropsWithChildren) {
    const [i18n] = useState(createI18n);
    return <I18nProvider i18n={i18n}>{children}</I18nProvider>;
}
