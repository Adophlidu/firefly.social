import { createMiddleware, createStart } from '@tanstack/react-start';

import { getLocaleFromRequest } from '#/helpers/getCookies.js';

// Resolve the locale from the incoming request (cookie -> Accept-Language -> en) so SSR
// renders the locale the client activates from document.cookie / navigator.language.
// It reaches the root route loader as `serverContext.locale` (see routes/__root.tsx).
// Note: providing a startInstance replaces Start's built-in CSRF middleware for server
// functions; this app has none today, so add createCsrfMiddleware here when it gains one.
const localeMiddleware = createMiddleware().server(({ request, next }) => {
    return next({ context: { locale: getLocaleFromRequest(request) } });
});

export const startInstance = createStart(() => ({
    requestMiddleware: [localeMiddleware],
}));
