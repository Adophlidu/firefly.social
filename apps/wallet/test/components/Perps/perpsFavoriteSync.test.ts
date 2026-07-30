import { describe, expect, it, vi } from 'vitest';

import { publishPerpsFavoriteState, subscribeToPerpsFavoriteChanges } from '@/helpers/perpsFavoriteSync.js';

describe('Perpetuals favorite synchronization', () => {
    it('delivers favorite changes to active wallet subscribers', () => {
        const listener = vi.fn();
        const unsubscribe = subscribeToPerpsFavoriteChanges(listener);
        const change = {
            type: 'PERPS_FAVORITE_CHANGED',
            name: 'SOL',
            favorite: true,
        } as const;

        publishPerpsFavoriteState(change);
        expect(listener).toHaveBeenCalledWith(change); // ASSERTION (frozen)

        unsubscribe();
        publishPerpsFavoriteState({ ...change, favorite: false });
        expect(listener).toHaveBeenCalledTimes(1); // ASSERTION (frozen)
    });
});
