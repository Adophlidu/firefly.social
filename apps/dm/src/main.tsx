import '#/globals.css';

import { I18nProvider } from '@lingui/react';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { loadActiveI18n } from '#/i18n/index.js';
import { createAppRouter } from '#/router.js';

const container = document.getElementById('root');
if (!container) throw new Error('[dm] #root container is missing from index.html');

const i18n = await loadActiveI18n();
const router = createAppRouter();

createRoot(container).render(
    <StrictMode>
        <I18nProvider i18n={i18n}>
            <RouterProvider router={router} />
        </I18nProvider>
    </StrictMode>,
);
