import type { Context } from '@farcaster/miniapp-host';
import { describe, expect, test, vi } from 'vitest';

import { FarcasterFrameHost, type FarcasterFrameHostDeps, type ParsedToken } from '../FarcasterFrameHost.js';

const context: Context.MiniAppContext = {
    user: { fid: 1 },
    client: { clientFid: 1, added: false },
};

function parseToken(token: string): ParsedToken {
    const [chain, asset] = token.split('/');
    const [, chainReference] = chain.split(':');
    const [namespace, reference] = asset.split(':');
    return { namespace, chainReference, reference };
}

function createHost() {
    const openWindow = vi.fn();
    const resolveAddressExplorerUrl = vi.fn((chainId: number, address: string) => `https://scan/${chainId}/${address}`);
    const deps = {
        siteUrl: 'https://firefly.social',
        chainIds: [1],
        openWindow,
        enqueueWarning: vi.fn(),
        messages: { failedToOpenMiniApp: 'failed', noProfileFound: 'none' },
        loadFrame: vi.fn(),
        hasCustodyWallet: vi.fn(),
        signInWithCustody: vi.fn(),
        captureSignInEvent: vi.fn(),
        resolveProfile: vi.fn(),
        resolveProfileUrl: vi.fn(),
        parseToken,
        resolveAddressExplorerUrl,
    } satisfies FarcasterFrameHostDeps;
    return { host: new FarcasterFrameHost(context, undefined, deps), openWindow, resolveAddressExplorerUrl };
}

describe('FarcasterFrameHost.openUrl', () => {
    test('opens http(s) URLs', () => {
        const { host, openWindow } = createHost();
        host.openUrl('https://example.com/page');
        host.openUrl('http://example.com/page');
        expect(openWindow).toHaveBeenNthCalledWith(1, 'https://example.com/page');
        expect(openWindow).toHaveBeenNthCalledWith(2, 'http://example.com/page');
    });

    test('drops other schemes and invalid URLs', () => {
        const { host, openWindow } = createHost();
        host.openUrl('javascript:alert(1)');
        host.openUrl('intent://scan#Intent;scheme=zxing;end');
        host.openUrl('data:text/html,<script>alert(1)</script>');
        host.openUrl('not a url');
        expect(openWindow).not.toHaveBeenCalled();
    });
});

describe('FarcasterFrameHost.viewToken', () => {
    test('encodes the erc20 reference into the token path', async () => {
        const { host, openWindow } = createHost();
        await host.viewToken({ token: 'eip155:8453/erc20:0xabc?x=1#frag' });
        expect(openWindow).toHaveBeenCalledWith('https://firefly.social/token/0xabc%3Fx%3D1%23frag?chainId=8453');
    });

    test('opens erc721 contracts on the explorer with a numeric chain id', async () => {
        const { host, openWindow, resolveAddressExplorerUrl } = createHost();
        await host.viewToken({ token: 'eip155:1/erc721:0xdef' });
        expect(resolveAddressExplorerUrl).toHaveBeenCalledWith(1, '0xdef');
        expect(openWindow).toHaveBeenCalledWith('https://scan/1/0xdef');
    });

    test('rejects chain references that are not positive integers', async () => {
        const { host, openWindow } = createHost();
        for (const token of [
            'eip155:0/erc20:0xabc',
            'eip155:-1/erc20:0xabc',
            'eip155:1e3/erc20:0xabc',
            'eip155:abc/erc20:0xabc',
            'eip155:1&x=2/erc20:0xabc',
        ]) {
            await expect(host.viewToken({ token })).rejects.toThrow('Invalid chain id');
        }
        expect(openWindow).not.toHaveBeenCalled();
    });

    test('rejects unsupported namespaces', async () => {
        const { host } = createHost();
        await expect(host.viewToken({ token: 'eip155:1/slip44:60' })).rejects.toThrow('Unsupported token type');
    });
});
