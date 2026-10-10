import '#/globals.css';

import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/dm';
import { installFireflyDevKeyFetch } from '@dimensiondev/utils/fireflyDevKey';
import { I18nProvider } from '@lingui/react';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { loadActiveI18n } from '#/i18n/index.js';
import { startThemeSync } from '#/lib/themeSync.js';
import { createAppRouter } from '#/router.js';

const container = document.getElementById('root');
if (!container) throw new Error('[dm] #root container is missing from index.html');

// The inline script in index.html sets the class before the first paint; this keeps it in
// sync with the host for the rest of the session. The app lives as long as the document,
// so the returned unsubscribe has no caller.
startThemeSync();

// Before the first query, so every Firefly API request carries the test-backend key.
if (envs.external.NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE === STATUS.Enabled) installFireflyDevKeyFetch();

const i18n = await loadActiveI18n();
const router = createAppRouter();

createRoot(container).render(
    <StrictMode>
        <I18nProvider i18n={i18n}>
            <RouterProvider router={router} />
        </I18nProvider>
    </StrictMode>,
);
