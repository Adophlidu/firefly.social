function escapeAttribute(value: string) {
    return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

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
        `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${href}"><title>Signing in</title><a id="c" href="${href}">Continue</a><script>location.replace(document.getElementById('c').href)</script>`,
        { status: 200, headers },
    );
}
