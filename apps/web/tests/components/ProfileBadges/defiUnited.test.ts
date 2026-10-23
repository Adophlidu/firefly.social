import { Source } from '@dimensiondev/enums';
import { describe, expect, test, vi } from 'vitest';

const { fetchDefiUnitedBadgeLevel } = vi.hoisted(() => ({ fetchDefiUnitedBadgeLevel: vi.fn() }));

vi.mock('@dimensiondev/ui/DefiUnitedBadge', () => ({ DefiUnitedBadge: () => null }));
vi.mock('#/batches/fetchDefiUnitedBadgeLevel.js', () => ({ fetchDefiUnitedBadgeLevel }));

import { defiUnitedBadge } from '#/components/ProfileBadges/definitions/defiUnited.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

const ADDRESS = '0xE529F6F85FDDA396FDF6C604CCC1D52432C0578C';

describe('defiUnitedBadge.query', () => {
    test('looks a wallet up by its lowercased address', async () => {
        const query = defiUnitedBadge.query({ type: 'wallet', address: ADDRESS });

        expect(query?.queryKey).toEqual(['defiunited-badge', ADDRESS.toLowerCase()]);
        await query?.queryFn();
        expect(fetchDefiUnitedBadgeLevel).toHaveBeenLastCalledWith('eth', ADDRESS.toLowerCase());
    });

    test('skips an empty or non-EVM wallet address', () => {
        expect(defiUnitedBadge.query({ type: 'wallet', address: '' })).toBeNull();
        expect(
            defiUnitedBadge.query({ type: 'wallet', address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU' }),
        ).toBeNull();
    });

    test('looks a social profile up by its platform and profile id', async () => {
        const profile = { source: Source.Farcaster, profileId: '1234' } as Profile;
        const query = defiUnitedBadge.query({ type: 'profile', profile });

        expect(query?.queryKey).toEqual(['defiunited-badge-profile', Source.Farcaster, '1234']);
        await query?.queryFn();
        expect(fetchDefiUnitedBadgeLevel).toHaveBeenLastCalledWith('farcaster', '1234');
    });
});
