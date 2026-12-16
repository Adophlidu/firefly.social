import { beforeEach, describe, expect, it, vi } from 'vitest';

const openFireflyPage = vi.fn(async () => {});
vi.mock('#/app/cs2/campaign.js', () => ({ openFireflyPage }));

const { openPredictorProfile, walletPredictionProfilePath } = await import('#/app/cs2/helpers/navigation.js');

describe('walletPredictionProfilePath', () => {
    it('points at the wallet profile prediction tab', () => {
        expect(walletPredictionProfilePath(' 0xAbC ')).toBe('/profile/wallet/0xAbC/prediction');
    });
});

describe('openPredictorProfile', () => {
    beforeEach(() => openFireflyPage.mockClear());

    it('sends the native app to the wallet prediction tab', async () => {
        await openPredictorProfile('acc-1', '0xabc');
        expect(openFireflyPage).toHaveBeenCalledWith('/profile/firefly/acc-1/trades/predictions', {
            nativePath: '/profile/wallet/0xabc/prediction',
        });
    });

    it('falls back to the web path without a wallet address', async () => {
        await openPredictorProfile('acc-1', null);
        expect(openFireflyPage).toHaveBeenCalledWith('/profile/firefly/acc-1/trades/predictions', {
            nativePath: undefined,
        });
    });
});
