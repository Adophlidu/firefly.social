import { describe, expect, test } from 'vitest';

import { isWalletDisabledPath, isWalletFabOnlyPath, isWalletOnDemandPath } from '#/helpers/walletDockPaths.js';

describe('walletDockPaths', () => {
    test.each(['/settings', '/settings/mutes', '/messages'])('%s disables the wallet', (pathname) => {
        expect(isWalletDisabledPath(pathname)).toBe(true);
    });

    test.each(['/', '/chat', '/event/cs2', '/perpetuals'])('%s does not disable the wallet', (pathname) => {
        expect(isWalletDisabledPath(pathname)).toBe(false);
    });

    test('collapses the closed drawer to a FAB on perps and event pages', () => {
        expect(isWalletFabOnlyPath('/perpetuals/BTC')).toBe(true);
        expect(isWalletFabOnlyPath('/event/cs2')).toBe(true);
        expect(isWalletFabOnlyPath('/events')).toBe(false);
        expect(isWalletFabOnlyPath('/')).toBe(false);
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
});
