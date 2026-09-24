// The only request headers the exception beacon proxy passes on to the tracker.
// sendBeacon always sends same-origin cookies, so forwarding "everything but
// hop-by-hop" would hand the HttpOnly session cookies and any Authorization
// header to the upstream. The tracker reads nothing else from the headers.
const FORWARDED_HEADERS = ['content-type', 'user-agent', 'accept-language'];

export function pickForwardedBeaconHeaders(source: Headers): Headers {
    const headers = new Headers();
    for (const name of FORWARDED_HEADERS) {
        const value = source.get(name);
        if (value) headers.set(name, value);
    }

    if (!headers.has('content-type')) headers.set('content-type', 'application/json');
    return headers;
}
