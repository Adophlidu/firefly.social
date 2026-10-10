import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    clearFireflyDevKey,
    FIREFLY_DEV_KEY_HEADER,
    installFireflyDevKeyFetch,
    isFireflyApiOrigin,
    isFireflyDevKeyOrigin,
    readFireflyDevKey,
    saveFireflyDevKey,
} from '../fireflyDevKey';

function createStorage() {
    const map = new Map<string, string>();
    return {
        getItem: (key: string) => map.get(key) ?? null,
        setItem: (key: string, value: string) => void map.set(key, value),
        removeItem: (key: string) => void map.delete(key),
    };
}

// A minimal document.cookie: a write sets or (Max-Age=0) removes one cookie.
function createDocument() {
    const jar = new Map<string, string>();
    return {
        get cookie() {
            return [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
        },
        set cookie(line: string) {
            const [pair] = line.split(';');
            const [name, value = ''] = pair.split('=');
            if (/Max-Age=0/.test(line)) jar.delete(name);
            else jar.set(name, value);
        },
    };
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue(new Response(null));
    vi.stubGlobal('window', {});
    vi.stubGlobal('location', { protocol: 'https:', href: 'https://firefly.social/' });
    vi.stubGlobal('document', createDocument());
    vi.stubGlobal('sessionStorage', createStorage());
    vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
    vi.unstubAllGlobals();
    delete (globalThis as { __fireflyDevKeyFetch?: boolean }).__fireflyDevKeyFetch;
});

describe('isFireflyApiOrigin', () => {
    it('matches the Firefly API origins only', () => {
        expect(isFireflyApiOrigin(new URL('https://api-dev.firefly.land/v1/x'))).toBe(true);
        expect(isFireflyApiOrigin(new URL('https://media.firefly.land/a.png'))).toBe(false);
        expect(isFireflyApiOrigin(new URL('https://example.com'))).toBe(false);
    });
});

describe('isFireflyDevKeyOrigin', () => {
    it('matches only the hosts behind the dev-key check', () => {
        expect(isFireflyDevKeyOrigin(new URL('https://api-dev.firefly.land/v1/x'))).toBe(true);
        expect(isFireflyDevKeyOrigin(new URL('https://mask-network-dev.firefly.land/v1/x'))).toBe(false);
        expect(isFireflyDevKeyOrigin(new URL('https://stamp-dev.firefly.land/avatar'))).toBe(false);
        expect(isFireflyDevKeyOrigin(new URL('https://api.firefly.land/v1/x'))).toBe(false);
    });
});

describe('dev key storage', () => {
    it('saves to sessionStorage and a session cookie, and clears both', () => {
        saveFireflyDevKey('s3cret');
        expect(sessionStorage.getItem('firefly_dev_key')).toBe('s3cret');
        expect(document.cookie).toBe('firefly_dev_key=s3cret');

        clearFireflyDevKey();
        expect(sessionStorage.getItem('firefly_dev_key')).toBeNull();
        expect(document.cookie).toBe('');
    });

    it('falls back to the cookie in a new tab and restores sessionStorage', () => {
        document.cookie = 'firefly_dev_key=from%20cookie; Path=/';
        expect(readFireflyDevKey()).toBe('from cookie');
        expect(sessionStorage.getItem('firefly_dev_key')).toBe('from cookie');
    });
});

describe('installFireflyDevKeyFetch', () => {
    it('adds the header to api-dev requests and leaves other hosts alone', async () => {
        saveFireflyDevKey('s3cret');
        installFireflyDevKeyFetch();

        await fetch('https://api-dev.firefly.land/v1/user', { headers: { Authorization: 'Bearer t' } });
        await fetch('https://example.com/a');
        // Not behind the key check, and its CORS policy would reject the header.
        await fetch('https://mask-network-dev.firefly.land/v1/calendar');

        const [, firstInit] = fetchMock.mock.calls[0];
        const headers = new Headers(firstInit.headers);
        expect(headers.get(FIREFLY_DEV_KEY_HEADER)).toBe('s3cret');
        expect(headers.get('Authorization')).toBe('Bearer t');
        expect(fetchMock.mock.calls[1][1]).toBeUndefined();
        expect(fetchMock.mock.calls[2][1]).toBeUndefined();
    });

    it('keeps the headers of a Request input', async () => {
        saveFireflyDevKey('s3cret');
        installFireflyDevKeyFetch();

        await fetch(new Request('https://api-dev.firefly.land/v1/x', { headers: { 'X-Test': '1' } }));

        const headers = new Headers(fetchMock.mock.calls[0][1].headers);
        expect(headers.get('X-Test')).toBe('1');
        expect(headers.get(FIREFLY_DEV_KEY_HEADER)).toBe('s3cret');
    });

    it('sends no header before a key is entered and wraps fetch only once', async () => {
        installFireflyDevKeyFetch();
        installFireflyDevKeyFetch();

        await fetch('https://api-dev.firefly.land/v1/x');

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock.mock.calls[0][1]).toBeUndefined();
    });
});
