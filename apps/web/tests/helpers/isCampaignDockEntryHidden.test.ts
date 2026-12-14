import { describe, expect, test, vi } from 'vitest';

import { isCampaignDockEntryHidden } from '#/helpers/isCampaignDockEntryHidden.js';
import { isWalletOnDemandPath } from '#/helpers/walletDockPaths.js';

vi.mock('#/constants/campaignDock.js', () => ({
    CAMPAIGN_DOCK_ENTRIES: { '/event/with-wallet': { wallet: true }, '/event/with-ai': { ai: true } },
}));

describe('isCampaignDockEntryHidden', () => {
    test.each(['/event/new-campaign', '/event/firefly-is-back', '/firefly-hotpot'])(
        'hides both on %s by default',
        (path) => {
            expect(isCampaignDockEntryHidden(path, 'wallet')).toBe(true);
            expect(isCampaignDockEntryHidden(path, 'ai')).toBe(true);
        },
    );

    test('shows only the entry a campaign turned on', () => {
        expect(isCampaignDockEntryHidden('/event/with-wallet', 'wallet')).toBe(false);
        expect(isCampaignDockEntryHidden('/event/with-wallet', 'ai')).toBe(true);
        expect(isCampaignDockEntryHidden('/event/with-ai', 'wallet')).toBe(true);
        expect(isCampaignDockEntryHidden('/event/with-ai', 'ai')).toBe(false);
    });

    test('exposes the wallet slot when a campaign turns it on', () => {
        expect(isWalletOnDemandPath('/event/with-wallet')).toBe(false);
    });

    test.each(['/', '/events', '/posts'])('leaves %s alone', (path) => {
        expect(isCampaignDockEntryHidden(path, 'wallet')).toBe(false);
        expect(isCampaignDockEntryHidden(path, 'ai')).toBe(false);
    });
});
