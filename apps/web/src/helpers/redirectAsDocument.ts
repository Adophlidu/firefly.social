function escapeAttribute(value: string) {
    return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// System colors follow the OS theme without shipping the app's palette here; the
// Continue link only fades in once the script navigation has visibly not happened.
const STYLE =
    ':root{color-scheme:light dark}html,body{height:100%;margin:0}' +
    'body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;' +
    'font:14px/1.5 system-ui,-apple-system,sans-serif;background:Canvas;color:GrayText}' +
    'a{color:LinkText;opacity:0;animation:show .3s ease 1.5s forwards}@keyframes show{to{opacity:1}}';

/**
 * Turn a 3xx response into a 200 HTML document that navigates to the same Location.
 * The response's other headers (Set-Cookie included) are kept, so the browser commits
 * the document, stores the cookies, and only then performs a same-origin script
 * navigation. Non-redirect responses are returned untouched.
 */
export function redirectAsDocument(response: Response) {
    const location = response.headers.get('location');
    if (!location || response.status < 300 || response.status > 399) return response;

    const headers = new Headers(response.headers);
    headers.delete('location');
    headers.delete('content-length');
    headers.set('content-type', 'text/html; charset=utf-8');
    headers.set('cache-control', 'no-cache, no-store, must-revalidate');

    const href = escapeAttribute(location);
    return new Response(
        `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
            `<meta http-equiv="refresh" content="0;url=${href}"><title>Signing in</title><style>${STYLE}</style></head>` +
            `<body><p>Signing in…</p><a id="c" href="${href}">Continue</a>` +
            `<script>location.replace(document.getElementById('c').href)</script></body></html>`,
        { status: 200, headers },
    );
}
