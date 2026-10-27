import { Source } from '@dimensiondev/enums';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/assets/farcaster-og/farcaster.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/farcaster-og/lens.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/farcaster-og/mixed.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/ui/Tooltip', () => ({ Tooltip: () => null }));
const { getFarcasterOgBadges, useIsMyRelatedProfile } = vi.hoisted(() => ({
    getFarcasterOgBadges: vi.fn(),
    useIsMyRelatedProfile: vi.fn(() => false),
}));
vi.mock('#/hooks/useIsMyRelatedProfile.js', () => ({ useIsMyRelatedProfile }));
vi.mock('#/providers/firefly/endpoint/getFarcasterOgBadges.js', () => ({
    FARCASTER_OG_BADGES_MAX_IDS: 25,
    getFarcasterOgBadges,
}));

import { FarcasterOgBadgeKind, fetchFarcasterOgBadge } from '#/batches/fetchFarcasterOgBadge.js';
import { farcasterOgBadge, FarcasterOgTip } from '#/components/ProfileBadges/definitions/farcasterOg.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

const LENS = '0xE529F6F85FDDA396FDF6C604CCC1D52432C0578C';

function profileOf(source: Source, profileId: string, handle = '') {
    return { source, profileId, handle } as Profile;
}

describe('farcasterOgBadge.query', () => {
    test('looks Lens accounts and Farcaster users up by profile id', () => {
        expect(farcasterOgBadge.query({ type: 'profile', profile: profileOf(Source.Lens, LENS) })?.queryKey).toEqual([
            'farcaster-og-badge',
            Source.Lens,
            LENS,
        ]);
        expect(
            farcasterOgBadge.query({ type: 'profile', profile: profileOf(Source.Farcaster, '15711') })?.queryKey,
        ).toEqual(['farcaster-og-badge', Source.Farcaster, '15711']);
    });

    test('skips ids the endpoint would reject, since one bad id fails the whole batch', () => {
        expect(farcasterOgBadge.query({ type: 'profile', profile: profileOf(Source.Lens, 'alice.lens') })).toBeNull();
        expect(farcasterOgBadge.query({ type: 'profile', profile: profileOf(Source.Farcaster, '0') })).toBeNull();
        expect(farcasterOgBadge.query({ type: 'profile', profile: profileOf(Source.Farcaster, 'dwr') })).toBeNull();
    });

    test('skips X and Bluesky profiles and bare wallet addresses', () => {
        expect(farcasterOgBadge.query({ type: 'profile', profile: profileOf(Source.Twitter, '1') })).toBeNull();
        expect(farcasterOgBadge.query({ type: 'profile', profile: profileOf(Source.Bsky, '1') })).toBeNull();
        expect(farcasterOgBadge.query({ type: 'wallet', address: LENS })).toBeNull();
    });
});

describe('fetchFarcasterOgBadge', () => {
    beforeEach(() => getFarcasterOgBadges.mockReset());

    test('batches Lens and Farcaster ids into one request and maps each badge', async () => {
        getFarcasterOgBadges.mockResolvedValue({
            lens: [{ id: LENS.toLowerCase(), badge: 'lens-only' }],
            farcaster: [
                { id: '15711', badge: 'both' },
                { id: '3', badge: 'farcaster-only' },
                { id: '4', badge: 'none' },
            ],
        });

        const results = await Promise.all([
            fetchFarcasterOgBadge(Source.Lens, LENS),
            fetchFarcasterOgBadge(Source.Farcaster, '15711'),
            fetchFarcasterOgBadge(Source.Farcaster, '3'),
            fetchFarcasterOgBadge(Source.Farcaster, '4'),
        ]);

        expect(getFarcasterOgBadges).toHaveBeenCalledTimes(1);
        expect(getFarcasterOgBadges).toHaveBeenCalledWith([LENS], ['15711', '3', '4']);
        expect(results).toEqual([
            FarcasterOgBadgeKind.Lens,
            FarcasterOgBadgeKind.Mixed,
            FarcasterOgBadgeKind.Farcaster,
            null,
        ]);
    });

    test('returns no badge for an id the response leaves out', async () => {
        getFarcasterOgBadges.mockResolvedValue({ lens: [], farcaster: [] });

        expect(await fetchFarcasterOgBadge(Source.Farcaster, '99')).toBeNull();
    });
});

describe('FarcasterOgTip', () => {
    const tip = (kind: FarcasterOgBadgeKind, isMine: boolean) =>
        renderToStaticMarkup(createElement(FarcasterOgTip, { kind, isMine }));
    const LINK =
        '<a href="https://gm.lens.xyz/" target="_blank" rel="noopener noreferrer" class="underline">Farcaster OG badge</a>';
    const AWARDED_LINK = LINK.replace('OG badge', 'OG Badge');

    test('tells the owner of a green or purple badge to connect the account they are missing', () => {
        const lensOnly = tip(FarcasterOgBadgeKind.Lens, true);
        expect(lensOnly).toContain(`${LINK} detected. Continue to connect your Farcaster account`);
        expect(lensOnly).toContain('<svg');

        const farcasterOnly = tip(FarcasterOgBadgeKind.Farcaster, true);
        expect(farcasterOnly).toContain(`${LINK} detected. Continue to connect your Lens account`);
        expect(farcasterOnly).toContain('<svg');
    });

    test('shows everyone else, and the owner of the mixed badge, what the badge is awarded for', () => {
        const AWARDED = `${AWARDED_LINK} - Awarded to users who verified their Farcaster accounts on Lens.`;
        for (const kind of Object.values(FarcasterOgBadgeKind)) {
            expect(tip(kind, false)).toBe(AWARDED);
        }
        expect(tip(FarcasterOgBadgeKind.Mixed, true)).toBe(AWARDED);
    });
});

describe('farcasterOgBadge.render', () => {
    test('checks ownership by the Firefly identity, which is the handle for Lens', () => {
        const render = (profile: Profile) =>
            renderToStaticMarkup(
                createElement(() =>
                    farcasterOgBadge.render(FarcasterOgBadgeKind.Lens, undefined, { type: 'profile', profile }),
                ),
            );

        render(profileOf(Source.Lens, LENS, 'alice'));
        expect(useIsMyRelatedProfile).toHaveBeenLastCalledWith(Source.Lens, 'alice');

        render(profileOf(Source.Farcaster, '15711', 'bob'));
        expect(useIsMyRelatedProfile).toHaveBeenLastCalledWith(Source.Farcaster, '15711');
    });
});
