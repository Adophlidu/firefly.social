import { describe, expect, it } from 'vitest';

import { isIframeBridgeMethod, isMethodAllowed, PARENT_SENDER_KIND, resolveRequestSender } from '#/requestPolicy.js';
import { IframeBridgeMethod } from '#/types.js';

function createWindow(): Window {
    return {} as Window;
}

describe('resolveRequestSender', () => {
    const walletWindow = createWindow();
    const resolveFrameKind = (source: MessageEventSource | null) => (source === walletWindow ? 'wallet' : null);

    it('names a registered frame by its kind', () => {
        expect(resolveRequestSender({ source: walletWindow, parentWindow: null, resolveFrameKind })).toEqual({
            kind: 'wallet',
        });
    });

    it('accepts the embedding parent window', () => {
        const parentWindow = createWindow();
        expect(resolveRequestSender({ source: parentWindow, parentWindow, resolveFrameKind })).toEqual({
            kind: PARENT_SENDER_KIND,
        });
    });

    it('ignores a window that is neither registered nor the parent', () => {
        const parentWindow = createWindow();
        const opener = createWindow();
        expect(resolveRequestSender({ source: opener, parentWindow: null, resolveFrameKind })).toBeNull();
        expect(resolveRequestSender({ source: opener, parentWindow, resolveFrameKind })).toBeNull();
        expect(resolveRequestSender({ source: null, parentWindow, resolveFrameKind })).toBeNull();
    });
});

describe('isIframeBridgeMethod', () => {
    it('accepts bridge methods and rejects prototype names', () => {
        expect(isIframeBridgeMethod(IframeBridgeMethod.COMPOSE)).toBe(true);
        expect(isIframeBridgeMethod('toString')).toBe(false);
        expect(isIframeBridgeMethod('constructor')).toBe(false);
        expect(isIframeBridgeMethod(undefined)).toBe(false);
    });
});

describe('isMethodAllowed', () => {
    const permissions = {
        wallet: [IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC, IframeBridgeMethod.NAVIGATE],
        chat: [IframeBridgeMethod.CHAT_NOTIFICATION],
    };

    it('allows a method listed for the frame kind', () => {
        expect(isMethodAllowed({ kind: 'wallet' }, IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC, permissions)).toBe(true);
    });

    it('denies a method the frame kind is not granted', () => {
        expect(isMethodAllowed({ kind: 'chat' }, IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC, permissions)).toBe(false);
    });

    it('denies everything to a kind the policy does not list', () => {
        expect(isMethodAllowed({ kind: 'activity' }, IframeBridgeMethod.LOGIN, permissions)).toBe(false);
    });

    it('never restricts the parent window, and nothing without a policy', () => {
        expect(
            isMethodAllowed({ kind: PARENT_SENDER_KIND }, IframeBridgeMethod.FIREFLY_WALLET_SIGN_MESSAGE, permissions),
        ).toBe(true);
        expect(isMethodAllowed({ kind: 'chat' }, IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC)).toBe(true);
    });
});
