import { afterEach, describe, expect, test, vi } from 'vitest';

async function loadTabs(comments: boolean) {
    vi.resetModules();
    vi.doMock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: { comments } }));
    return import('#/constants/fireflyProfile.js');
}

describe('FIREFLY_PROFILE_TABS', () => {
    afterEach(() => {
        vi.doUnmock('#/constants/featureFlags.js');
    });

    test('puts Takes after Trades while the comments switch is on', async () => {
        const { FIREFLY_PROFILE_TABS, isFireflyProfileTab } = await loadTabs(true);
        expect(FIREFLY_PROFILE_TABS).toEqual(['portfolio', 'assets', 'trades', 'takes']);
        expect(isFireflyProfileTab('takes')).toBe(true);
    });

    test('has no Takes tab while the comments switch is off', async () => {
        const { FIREFLY_PROFILE_TABS, isFireflyProfileTab } = await loadTabs(false);
        expect(FIREFLY_PROFILE_TABS).toEqual(['portfolio', 'assets', 'trades']);
        expect(isFireflyProfileTab('takes')).toBe(false);
    });
});
