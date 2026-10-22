import { Source, SourceInURL, WalletSource } from '@dimensiondev/enums';
import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getRelatedProfiles } from '#/app/[locale]/(settings)/components/waitForDisconnectConfirmation.js';
import type { FireflyWalletConnection } from '#/providers/types/Firefly.js';
import { getProfilesByIds } from '#/services/getProfilesByIds.js';

vi.mock('#/services/getProfilesByIds.js', () => ({ getProfilesByIds: vi.fn() }));
vi.mock('#/controllers/openConfirmModal.js', () => ({ openAndWaitForCloseConfirmModal: vi.fn() }));

function createConnection(identities: FireflyIdentity[]): FireflyWalletConnection {
    return {
        address: '0x0000000000000000000000000000000000000001',
        avatar: '',
        canReport: false,
        ens: [],
        platform: 'eth',
        provider: '',
        source: WalletSource.Farcaster,
        twitterId: '',
        identities,
    };
}

describe('getRelatedProfiles', () => {
    beforeEach(() => {
        vi.mocked(getProfilesByIds).mockReset();
        vi.mocked(getProfilesByIds).mockResolvedValue([]);
    });

    it('skips the Farcaster lookup when the wallet has only Lens identities', async () => {
        await getRelatedProfiles(createConnection([{ id: 'lens-1', source: Source.Lens }]));

        expect(getProfilesByIds).toHaveBeenCalledTimes(1);
        expect(getProfilesByIds).toHaveBeenCalledWith(SourceInURL.Lens, ['lens-1']);
    });

    it('still opens the confirmation when the Farcaster lookup would reject an empty list', async () => {
        vi.mocked(getProfilesByIds).mockImplementation(async (_source, ids) => {
            if (!ids.length) throw new Error('empty fid list');
            return [];
        });

        await expect(getRelatedProfiles(createConnection([{ id: 'lens-1', source: Source.Lens }]))).resolves.toEqual(
            [],
        );
    });

    it('looks up both sources when both identities are present', async () => {
        await getRelatedProfiles(
            createConnection([
                { id: 'lens-1', source: Source.Lens },
                { id: '42', source: Source.Farcaster },
            ]),
        );

        expect(getProfilesByIds).toHaveBeenCalledWith(SourceInURL.Lens, ['lens-1']);
        expect(getProfilesByIds).toHaveBeenCalledWith(SourceInURL.Farcaster, ['42']);
    });

    it('makes no lookups for a wallet without identities', async () => {
        await expect(getRelatedProfiles(createConnection([]))).resolves.toEqual([]);
        expect(getProfilesByIds).not.toHaveBeenCalled();
    });
});
