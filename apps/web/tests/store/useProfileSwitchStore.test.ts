import { Source } from '@dimensiondev/enums';
import { afterEach, describe, expect, it } from 'vitest';

import { isFreshProfileSwitch, useProfileSwitchStore } from '#/store/useProfileSwitchStore.js';

const SWITCH = {
    source: Source.Farcaster,
    identity: { source: Source.Farcaster, id: '1' },
    profiles: [],
    fireflyAccount: null,
} as const;

describe('useProfileSwitchStore', () => {
    afterEach(() => useProfileSwitchStore.getState().clear());

    it('records and clears a pending switch', () => {
        useProfileSwitchStore.getState().start({ ...SWITCH, profiles: [] });
        expect(useProfileSwitchStore.getState().pending?.source).toBe(Source.Farcaster);
        useProfileSwitchStore.getState().clear();
        expect(useProfileSwitchStore.getState().pending).toBeNull();
    });

    it('treats an old switch as stale', () => {
        const pending = { ...SWITCH, profiles: [], startedAt: 1_000 };
        expect(isFreshProfileSwitch(null)).toBe(false);
        expect(isFreshProfileSwitch(pending, 2_000)).toBe(true);
        expect(isFreshProfileSwitch(pending, 1_000 + 15_000)).toBe(false);
    });
});
