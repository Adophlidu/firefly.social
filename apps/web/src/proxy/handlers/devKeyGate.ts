import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { FIREFLY_DEV_KEY_COOKIE, FIREFLY_DEV_KEY_STORAGE_KEY } from '@dimensiondev/utils/fireflyDevKey';
import { type NextRequest, NextResponse } from 'next/server.js';

import { logger } from '#/libs/Logger.js';

// A standalone page, not a route: it renders before the app, the CSP handler and the locale
// rewrite run, and works the same for the wallet/DM iframe paths. Test deployments only,
// so the copy stays in English rather than going through Lingui.
function renderGatePage(invalid: boolean) {
    const config = JSON.stringify({
        cookie: FIREFLY_DEV_KEY_COOKIE,
        storageKey: FIREFLY_DEV_KEY_STORAGE_KEY,
        invalid,
    });
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Firefly test environment</title>
<style>
:root { color-scheme: light dark; font-family: system-ui, sans-serif; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 16px; box-sizing: border-box; }
form { width: 100%; max-width: 360px; display: grid; gap: 12px; }
h1 { margin: 0; font-size: 20px; }
p { margin: 0; font-size: 14px; opacity: 0.7; }
input, button { font: inherit; padding: 10px 12px; border-radius: 8px; border: 1px solid #8884; }
button { cursor: pointer; background: #8b5cf6; color: #fff; border: none; }
.error { color: #ef4444; opacity: 1; }
</style>
</head>
<body>
<form id="gate">
<h1>Firefly test environment</h1>
<p>Enter the access key to continue.</p>
${invalid ? '<p class="error">That key is not valid.</p>' : ''}
<input id="key" type="password" autocomplete="off" required autofocus>
<button type="submit">Continue</button>
</form>
<script>
(function () {
    var c = ${config};
    function save(key) {
        try { sessionStorage.setItem(c.storageKey, key); } catch (e) {}
        var secure = location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = c.cookie + '=' + encodeURIComponent(key) + '; Path=/; SameSite=Lax' + secure;
        location.reload();
    }
    var stored = '';
    try { stored = sessionStorage.getItem(c.storageKey) || ''; } catch (e) {}
    if (c.invalid) {
        try { sessionStorage.removeItem(c.storageKey); } catch (e) {}
    } else if (stored) {
        // The tab still has the key but the cookie is gone: restore it and retry.
        save(stored);
        return;
    }
    document.getElementById('gate').addEventListener('submit', function (event) {
        event.preventDefault();
        var key = document.getElementById('key').value.trim();
        if (key) save(key);
    });
})();
</script>
</body>
</html>`;
}

/**
 * Debug mode for test deployments (`NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE`): a visitor whose
 * `firefly_dev_key` cookie does not match `FIREFLY_DEV_KEY` gets the key form instead of
 * the page. Server-rendered pages fetch the test backend with the deployment's key, so
 * this check is what keeps their data from visitors without one.
 */
export function handleDevKeyGate(request: NextRequest) {
    if (envs.external.NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE !== STATUS.Enabled) return;

    const expected = envs.internal.FIREFLY_DEV_KEY;
    const provided = request.cookies.get(FIREFLY_DEV_KEY_COOKIE)?.value ?? '';
    if (expected && provided === expected) return;

    if (!expected) logger.error('[devKeyGate] NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE is on but FIREFLY_DEV_KEY is not set.');

    const invalid = provided !== '';
    const response = new NextResponse(renderGatePage(invalid), {
        status: 401,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex, nofollow',
        },
    });
    if (invalid) response.cookies.delete(FIREFLY_DEV_KEY_COOKIE);
    return response;
}
