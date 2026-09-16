'use client';

import { memo, useEffect } from 'react';

import { useLocale } from '#/components/LinguiClientProvider.js';

/** Keeps <html lang> in sync once a stored locale override differs from the server-resolved one. */
export const LangSync = memo(function LangSync() {
    const { locale } = useLocale();

    useEffect(() => {
        document.documentElement.lang = locale;
    }, [locale]);

    return null;
});
