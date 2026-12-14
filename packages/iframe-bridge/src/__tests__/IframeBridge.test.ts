import { afterEach, describe, expect, it, vi } from 'vitest';

import { registerBridgeFrame } from '#/frameRegistry.js';
import { getTargetWindow } from '#/getTargetWindow.js';
import { IframeBridgeProvider } from '#/IframeBridge.js';
import { type IframeBridgeMessage, IframeBridgeMethod } from '#/types.js';

vi.mock('#/getTargetWindow.js', () => ({
    getTargetWindow: vi.fn(),
}));

const ORIGIN = 'https://firefly.social';

type Listener = (event: MessageEvent) => void;

/** A minimal window: enough for the bridge to install its listener and check the page origin. */
function createWindow(parent?: Window) {
    const listeners = new Set<Listener>();
    const win = {
        location: { origin: ORIGIN },
        addEventListener: (_type: string, listener: Listener) => listeners.add(listener),
        removeEventListener: (_type: string, listener: Listener) => listeners.delete(listener),
    } as unknown as Window;
    // A top-level page is its own parent.
    Object.assign(win, { parent: parent ?? win });
    return {
        win,
        dispatch: (event: Partial<MessageEvent>) => listeners.forEach((listener) => listener(event as MessageEvent)),
    };
}

function createPeer() {
    const postMessage = vi.fn();
    const contentWindow = { postMessage } as unknown as Window;
    return { contentWindow, postMessage, frame: { contentWindow } as unknown as HTMLIFrameElement };
}

function requestMessage(method: IframeBridgeMethod, params: unknown, id = 'req-1'): IframeBridgeMessage {
    return { type: 'iframe-bridge-request', method, id, params };
}

/** The listener answers through a promise chain; a macrotask lets it settle. */
function flush() {
    return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('IframeBridgeProvider.onRequest', () => {
    const cleanups: Array<() => void> = [];

    afterEach(() => {
        cleanups.splice(0).forEach((cleanup) => cleanup());
        vi.unstubAllGlobals();
    });

    function setupHost(permissions?: Record<string, IframeBridgeMethod[]>) {
        const { win, dispatch } = createWindow();
        vi.stubGlobal('window', win);
        const handler = vi.fn(async () => 'ok');
        const provider = new IframeBridgeProvider();
        cleanups.push(provider.onRequest(handler, permissions ? { permissions } : undefined));
        return { dispatch, handler };
    }

    it('ignores a same-origin request from a window the host did not register', async () => {
        const { dispatch, handler } = setupHost();
        const stranger = createPeer();

        dispatch({
            origin: ORIGIN,
            source: stranger.contentWindow,
            data: requestMessage(IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC, { method: 'eth_sign' }),
        });
        await flush();

        expect(handler).not.toHaveBeenCalled();
        expect(stranger.postMessage).not.toHaveBeenCalled();
    });

    it('dispatches for a registered frame, tells the handler its kind and replies to that frame', async () => {
        const { dispatch, handler } = setupHost({ wallet: [IframeBridgeMethod.NAVIGATE] });
        const wallet = createPeer();
        cleanups.push(registerBridgeFrame('wallet', wallet.frame));

        dispatch({
            origin: ORIGIN,
            source: wallet.contentWindow,
            data: requestMessage(IframeBridgeMethod.NAVIGATE, { path: '/x' }),
        });
        await flush();

        expect(handler).toHaveBeenCalledWith(IframeBridgeMethod.NAVIGATE, { path: '/x' }, { kind: 'wallet' });
        expect(wallet.postMessage).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'iframe-bridge-response', id: 'req-1', payload: { result: 'ok' } }),
            expect.anything(),
        );
    });

    it('refuses a method outside the frame kind policy without running the handler', async () => {
        const { dispatch, handler } = setupHost({ chat: [IframeBridgeMethod.CHAT_NOTIFICATION] });
        const chat = createPeer();
        cleanups.push(registerBridgeFrame('chat', chat.frame));

        dispatch({
            origin: ORIGIN,
            source: chat.contentWindow,
            data: requestMessage(IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC, { method: 'eth_sign' }),
        });
        await flush();

        expect(handler).not.toHaveBeenCalled();
        expect(chat.postMessage).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'iframe-bridge-response',
                id: 'req-1',
                payload: { error: expect.stringContaining('not permitted for chat frames') },
            }),
            expect.anything(),
        );
    });

    it('stops dispatching for a frame once it is unregistered', async () => {
        const { dispatch, handler } = setupHost({ dm: [IframeBridgeMethod.LOGIN] });
        const dm = createPeer();
        const unregister = registerBridgeFrame('dm', dm.frame);
        unregister();

        dispatch({ origin: ORIGIN, source: dm.contentWindow, data: requestMessage(IframeBridgeMethod.LOGIN, {}) });
        await flush();

        expect(handler).not.toHaveBeenCalled();
    });

    it('accepts requests from the parent window when embedded, regardless of policy', async () => {
        const parent = createPeer();
        const { win, dispatch } = createWindow(parent.contentWindow);
        vi.stubGlobal('window', win);
        const handler = vi.fn(async () => 'signed');
        const provider = new IframeBridgeProvider();
        cleanups.push(provider.onRequest(handler, { permissions: {} }));

        dispatch({
            origin: ORIGIN,
            source: parent.contentWindow,
            data: requestMessage(IframeBridgeMethod.FIREFLY_WALLET_SIGN_MESSAGE, { message: 'hi' }),
        });
        await flush();

        expect(handler).toHaveBeenCalledWith(
            IframeBridgeMethod.FIREFLY_WALLET_SIGN_MESSAGE,
            { message: 'hi' },
            { kind: 'parent' },
        );
        expect(parent.postMessage).toHaveBeenCalledWith(
            expect.objectContaining({ payload: { result: 'signed' } }),
            expect.anything(),
        );
    });

    it('rejects prototype method names from the parent instead of dispatching them', async () => {
        const parent = createPeer();
        const { win, dispatch } = createWindow(parent.contentWindow);
        vi.stubGlobal('window', win);
        const handler = vi.fn(async () => 'ok');
        const provider = new IframeBridgeProvider();
        // The wallet host installs no per-kind policy, so the parent would otherwise be unrestricted.
        cleanups.push(provider.onRequest(handler));

        for (const method of ['toString', 'constructor']) {
            dispatch({
                origin: ORIGIN,
                source: parent.contentWindow,
                data: { type: 'iframe-bridge-request', method, id: method, params: {} },
            });
        }
        await flush();

        expect(handler).not.toHaveBeenCalled();
        expect(parent.postMessage).toHaveBeenCalledTimes(2);
        for (const [message] of parent.postMessage.mock.calls) {
            expect(message).toEqual(
                expect.objectContaining({
                    type: 'iframe-bridge-response',
                    payload: { error: expect.stringContaining('Unknown bridge method') },
                }),
            );
        }
    });
});

describe('IframeBridgeProvider.request response binding', () => {
    const cleanups: Array<() => void> = [];

    afterEach(() => {
        cleanups.splice(0).forEach((cleanup) => cleanup());
        vi.unstubAllGlobals();
        vi.mocked(getTargetWindow).mockReset();
    });

    it('accepts a response only from the window the request was posted to', async () => {
        const { win, dispatch } = createWindow();
        const wallet = createPeer();
        const dm = createPeer();

        vi.stubGlobal('window', win);
        vi.mocked(getTargetWindow).mockResolvedValue(wallet.contentWindow);
        cleanups.push(registerBridgeFrame('wallet', wallet.frame));
        cleanups.push(registerBridgeFrame('dm', dm.frame));

        const provider = new IframeBridgeProvider();
        cleanups.push(() => provider.destroy());

        const pending = provider.request(
            IframeBridgeMethod.FIREFLY_WALLET_SIGN_MESSAGE,
            { message: 'hi', address: '0x1', chainId: '0x1' },
            { targetIframeId: 'wallet', timeoutMs: 200 },
        );

        await vi.waitFor(() => expect(wallet.postMessage).toHaveBeenCalled());
        const posted = wallet.postMessage.mock.calls[0]?.[0] as IframeBridgeMessage;
        expect(posted.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

        // A registered but wrong peer answers first with a forged signature.
        dispatch({
            origin: ORIGIN,
            source: dm.contentWindow,
            data: {
                type: 'iframe-bridge-response',
                method: IframeBridgeMethod.FIREFLY_WALLET_SIGN_MESSAGE,
                id: posted.id,
                payload: { result: '0xforged' },
            },
        });

        // The real wallet answers second.
        dispatch({
            origin: ORIGIN,
            source: wallet.contentWindow,
            data: {
                type: 'iframe-bridge-response',
                method: IframeBridgeMethod.FIREFLY_WALLET_SIGN_MESSAGE,
                id: posted.id,
                payload: { result: '0xreal' },
            },
        });

        await expect(pending).resolves.toBe('0xreal');
    });
});

describe('IframeBridgeProvider.abortPendingRequests', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.mocked(getTargetWindow).mockReset();
    });

    it('rejects every request still waiting for an answer, with the given reason', async () => {
        // An embedded page whose parent answers nothing.
        const parent = createWindow().win;
        Object.assign(parent, { document: { readyState: 'complete' }, postMessage: vi.fn() });
        const { win } = createWindow(parent);
        vi.stubGlobal('window', win);
        vi.mocked(getTargetWindow).mockResolvedValue(parent);
        const provider = new IframeBridgeProvider();

        const first = provider.request(IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC, { method: 'eth_chainId' });
        const second = provider.request(IframeBridgeMethod.FIREFLY_WALLET_SIGN_MESSAGE, {
            chainId: '0x1',
            address: '0x1',
            message: 'm',
        });
        await flush();

        provider.abortPendingRequests('reloaded');

        await expect(first).rejects.toThrow('reloaded');
        await expect(second).rejects.toThrow('reloaded');
    });
});
