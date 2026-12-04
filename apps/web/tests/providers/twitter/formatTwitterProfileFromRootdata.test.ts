import { Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { formatTwitterProfileFromRootdata } from '#/providers/twitter/formatTwitterProfileFromRootdata.js';
import type { RootdataPeople } from '#/providers/types/Firefly.js';

function makePeople(detail: Partial<NonNullable<RootdataPeople['people_detail']>>) {
    return {
        people_id: 1,
        people_name: 'Ryan Fang',
        head_img: 'https://example.com/avatar.jpg',
        people_detail: {
            introduce: 'Co-founder, with @ankr',
            one_liner: 'Co-Founder at Ankr',
            followers: 12014,
            people_x_handle: 'ryanfang95',
            x_id: null,
            ...detail,
        },
    } as unknown as RootdataPeople;
}

describe('formatTwitterProfileFromRootdata', () => {
    it('falls back to the handle as profile id when the backend sends no x_id', () => {
        const profile = formatTwitterProfileFromRootdata(makePeople({ x_id: null }));

        expect(profile.profileId).toBe('ryanfang95');
        expect(profile.handle).toBe('ryanfang95');
        expect(profile.source).toBe(Source.Twitter);
    });

    it('keeps x_id as profile id when present', () => {
        expect(formatTwitterProfileFromRootdata(makePeople({ x_id: '123456' })).profileId).toBe('123456');
    });

    it('does not throw when the introduction is missing', () => {
        const profile = formatTwitterProfileFromRootdata(makePeople({ introduce: undefined }));

        expect(profile.bio).toBe('Co-Founder at Ankr');
        expect(profile.bioContext?.mentions).toEqual([]);
    });

    it('rejects an entry without a handle', () => {
        expect(() => formatTwitterProfileFromRootdata(makePeople({ people_x_handle: '' }))).toThrow();
    });
});
