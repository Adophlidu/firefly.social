import type { Account } from '@lens-protocol/client';
import { describe, expect, it } from 'vitest';

import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';

describe('formatLensProfileV3', () => {
    it('defaults follow abilities when the API omits account operations', () => {
        const profile = formatLensProfileV3({
            address: '0x123',
            owner: '0x123',
            operations: null,
        } as unknown as Account);

        expect(profile.canFollow).toBe(true);
        expect(profile.canUnfollow).toBe(true);
    });
});
