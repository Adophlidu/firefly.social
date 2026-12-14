import { describe, expect, test } from 'vitest';

import { isWalletAttachDefaultPath, isWalletDisabledPath, isWalletOnDemandPath } from '#/helpers/walletDockPaths.js';

describe('walletDockPaths', () => {
    test.each(['/settings', '/settings/mutes', '/messages'])('%s disables the wallet', (pathname) => {
        expect(isWalletDisabledPath(pathname)).toBe(true);
    });

    test.each(['/', '/chat', '/event/cs2', '/perpetuals'])('%s does not disable the wallet', (pathname) => {
        expect(isWalletDisabledPath(pathname)).toBe(false);
    });

    test('opens on demand only on chat and campaign pages', () => {
        expect(isWalletOnDemandPath('/chat')).toBe(true);
        expect(isWalletOnDemandPath('/chat/abc')).toBe(true);
        expect(isWalletOnDemandPath('/event/cs2')).toBe(true);
        expect(isWalletOnDemandPath('/event/new-campaign')).toBe(true);
        expect(isWalletOnDemandPath('/event/firefly-is-back')).toBe(true);
        expect(isWalletOnDemandPath('/events')).toBe(false);
        expect(isWalletOnDemandPath('/')).toBe(false);
    });

    test('defaults wallet to attached on perps and prediction market detail pages', () => {
        expect(isWalletAttachDefaultPath('/perpetuals')).toBe(true);
        expect(isWalletAttachDefaultPath('/perpetuals/BTC')).toBe(true);
        expect(isWalletAttachDefaultPath('/zh-Hans/perpetuals/ETH')).toBe(true);
        expect(isWalletAttachDefaultPath('/polymarket/event/will-eth-hit-10k')).toBe(true);

        expect(isWalletAttachDefaultPath('/')).toBe(false);
        expect(isWalletAttachDefaultPath('/posts')).toBe(false);
        expect(isWalletAttachDefaultPath('/predictions')).toBe(false);
        expect(isWalletAttachDefaultPath('/polymarket/profile/0x123')).toBe(false);
    });
});
