import type { Locale } from '@dimensiondev/enums';
import { I18nProvider } from '@lingui/react';
import { isServer } from '@tanstack/react-query';
import { type PropsWithChildren, useMemo } from 'react';

import { setupAndActiveI18n, setupLocalForClient } from '#/i18n/index.js';

type LinguiClientProviderProps = PropsWithChildren<{ locale: Locale }>;

export function LinguiClientProvider({ locale, children }: LinguiClientProviderProps) {
    if (isServer) {
        // Synchronous on purpose: resolving the locale here from the request (via the
        // root loader) renders the same text the client activates during hydration. A
        // Promise-returning branch would stream inside a suspense boundary and turn any
        // residual text mismatch into the structural React #418 variant that
        // suppressHydrationWarning cannot cover.
        return <I18nProvider i18n={setupAndActiveI18n(locale)}>{children}</I18nProvider>;
    }
    return <Client>{children}</Client>;
}

function Client({ children }: PropsWithChildren) {
    // Run setup during render (not useLayoutEffect) so that dayjs locale is set
    // before child components render and call dayjs().format().
    const i18n = useMemo(() => setupLocalForClient(), []);
    return <I18nProvider i18n={i18n}>{children}</I18nProvider>;
}
