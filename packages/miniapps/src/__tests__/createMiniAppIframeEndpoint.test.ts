import { describe, expect, test, vi } from 'vitest';

import { createMiniAppIframeEndpoint, resolveMiniAppOrigin } from '../createMiniAppIframeEndpoint.js';

const MINI_APP_ORIGIN = 'https://mini.example';

function createFakeWindow() {
    return { postMessage: vi.fn() };
}

function createMessageEvent(source: unknown, origin: string, data: unknown = { type: 'APPLY' }) {
    const event = new Event('message');
    Object.defineProperties(event, {
        source: { value: source },
        origin: { value: origin },
        data: { value: data },
    });
    return event;
}

function setup(contentWindow: ReturnType<typeof createFakeWindow> | null = createFakeWindow()) {
    const target = new EventTarget();
    const iframe = { contentWindow } as unknown as HTMLIFrameElement;
    const endpoint = createMiniAppIframeEndpoint({ iframe, origin: MINI_APP_ORIGIN, target });
    const listener = vi.fn();
    endpoint.addEventListener('message', listener);
    return { target, iframe, endpoint, listener, contentWindow };
}

describe('resolveMiniAppOrigin', () => {
    test('returns the origin of http(s) URLs', () => {
        expect(resolveMiniAppOrigin('https://mini.example/app?x=1')).toBe('https://mini.example');
        expect(resolveMiniAppOrigin('http://localhost:3000/app')).toBe('http://localhost:3000');
    });

    test('rejects other schemes and unparsable URLs', () => {
        expect(resolveMiniAppOrigin('javascript:alert(1)')).toBeNull();
        expect(resolveMiniAppOrigin('data:text/html,hi')).toBeNull();
        expect(resolveMiniAppOrigin('not a url')).toBeNull();
        expect(resolveMiniAppOrigin(null)).toBeNull();
        expect(resolveMiniAppOrigin(undefined)).toBeNull();
    });
});

describe('createMiniAppIframeEndpoint', () => {
    test('delivers messages posted by the iframe window from the mini app origin', () => {
        const { target, listener, contentWindow } = setup();
        const event = createMessageEvent(contentWindow, MINI_APP_ORIGIN);

        target.dispatchEvent(event);

        expect(listener).toHaveBeenCalledTimes(1);
        expect(listener).toHaveBeenCalledWith(event);
    });

    test('drops messages from another window even when the origin matches', () => {
        const { target, listener } = setup();

        target.dispatchEvent(createMessageEvent(createFakeWindow(), MINI_APP_ORIGIN));

        expect(listener).not.toHaveBeenCalled();
    });

    test('drops messages from the iframe window once it navigated to another origin', () => {
        const { target, listener, contentWindow } = setup();

        target.dispatchEvent(createMessageEvent(contentWindow, 'https://evil.example'));

        expect(listener).not.toHaveBeenCalled();
    });

    test('drops every message while the iframe has no window', () => {
        const { target, listener } = setup(null);

        target.dispatchEvent(createMessageEvent(null, MINI_APP_ORIGIN));

        expect(listener).not.toHaveBeenCalled();
    });

    test('supports listener objects and removes the wrapped listener', () => {
        const { target, endpoint, contentWindow } = setup();
        const handleEvent = vi.fn();
        const listener = { handleEvent };
        endpoint.addEventListener('message', listener);

        target.dispatchEvent(createMessageEvent(contentWindow, MINI_APP_ORIGIN));
        expect(handleEvent).toHaveBeenCalledTimes(1);

        endpoint.removeEventListener('message', listener);
        target.dispatchEvent(createMessageEvent(contentWindow, MINI_APP_ORIGIN));
        expect(handleEvent).toHaveBeenCalledTimes(1);
    });

    test('replies only to the mini app origin', () => {
        const { endpoint, contentWindow } = setup();

        endpoint.postMessage({ id: '1' });
        endpoint.emit({ event: 'primary_button_clicked' });
        endpoint.emitEthProvider('chainChanged', ['0x1']);

        expect(contentWindow?.postMessage).toHaveBeenNthCalledWith(1, { id: '1' }, MINI_APP_ORIGIN, undefined);
        expect(contentWindow?.postMessage).toHaveBeenNthCalledWith(
            2,
            { type: 'frameEvent', event: { event: 'primary_button_clicked' } },
            MINI_APP_ORIGIN,
            undefined,
        );
        expect(contentWindow?.postMessage).toHaveBeenNthCalledWith(
            3,
            { type: 'frameEthProviderEvent', event: 'chainChanged', params: ['0x1'] },
            MINI_APP_ORIGIN,
            undefined,
        );
    });
});
