import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { RootdataPeople } from '#/providers/types/Firefly.js';

const mocks = vi.hoisted(() => ({
    fetch: vi.fn(),
    getTwitterTopPeople: vi.fn(),
    holder: { session: null as object | null },
}));

vi.mock('#/providers/twitter/SessionHolder.js', () => ({
    twitterSessionHolder: {
        get session() {
            return mocks.holder.session;
        },
        fetch: mocks.fetch,
    },
}));

vi.mock('#/providers/firefly/endpoint/getTwitterTopPeople.js', () => ({
    getTwitterTopPeople: mocks.getTwitterTopPeople,
}));

import { officialSocialMediaProvider } from '#/providers/twitter/OfficialSocialMedia.js';

function makePeople(handle: string) {
    return {
        people_name: handle,
        head_img: 'https://example.com/avatar.jpg',
        people_detail: {
            introduce: '',
            one_liner: '',
            followers: 1,
            following: 2,
            people_x_handle: handle,
            x_id: null,
        },
    } as unknown as RootdataPeople;
}

function makeUser(id: string, username: string) {
    return { id, username, name: username, profile_image_url: 'https://example.com/a_normal.jpg' };
}

describe('OfficialSocialMedia.getSuggestedFollows', () => {
    beforeEach(() => {
        mocks.fetch.mockReset();
        mocks.holder.session = null;
        mocks.getTwitterTopPeople.mockResolvedValue({
            items: [makePeople('RyanFang95'), makePeople('renamed_user'), makePeople('kaepora')],
        });
    });

    it('signed out: shows the recommendations with the handle as profile id, without calling X', async () => {
        const result = await officialSocialMediaProvider.getSuggestedFollows();

        expect(result.data.map((x) => x.profileId)).toEqual(['RyanFang95', 'renamed_user', 'kaepora']);
        expect(mocks.fetch).not.toHaveBeenCalled();
        expect(result.nextIndicator?.id).toBe('2');
    });

    it('signed out: leaves out an all-digit handle, which would be read as a user id', async () => {
        mocks.getTwitterTopPeople.mockResolvedValue({ items: [makePeople('123456'), makePeople('kaepora')] });

        const result = await officialSocialMediaProvider.getSuggestedFollows();

        expect(result.data.map((x) => x.profileId)).toEqual(['kaepora']);
    });

    it('signed in: keeps an all-digit handle, since it is looked up as a username', async () => {
        mocks.holder.session = {};
        mocks.getTwitterTopPeople.mockResolvedValue({ items: [makePeople('123456')] });
        mocks.fetch.mockResolvedValue({ success: true, data: [makeUser('987', '123456')] });

        const result = await officialSocialMediaProvider.getSuggestedFollows();

        expect(JSON.parse(mocks.fetch.mock.calls[0][1].body)).toEqual({ usernames: ['123456'] });
        expect(result.data.map((x) => [x.profileId, x.handle])).toEqual([['987', '123456']]);
    });

    it('signed in: swaps in the real profiles by handle, ignoring case, and drops unresolved ones', async () => {
        mocks.holder.session = {};
        mocks.fetch.mockResolvedValue({
            success: true,
            // X answers in its own order and with the canonical casing.
            data: [makeUser('2', 'kaepora'), makeUser('1', 'ryanfang95')],
        });

        const result = await officialSocialMediaProvider.getSuggestedFollows();

        expect(result.data.map((x) => [x.profileId, x.handle])).toEqual([
            ['1', 'ryanfang95'],
            ['2', 'kaepora'],
        ]);
        expect(result.nextIndicator?.id).toBe('2');
    });
});

describe('OfficialSocialMedia.follow', () => {
    beforeEach(() => {
        mocks.fetch.mockReset();
    });

    it('sends a numeric profile id as is', async () => {
        mocks.fetch.mockResolvedValue({ success: true, data: true });

        await officialSocialMediaProvider.follow('42');

        expect(mocks.fetch.mock.calls.map((x) => x[0])).toEqual(['/api/twitter/follow/42']);
    });

    it('resolves a handle to the numeric id first', async () => {
        mocks.fetch
            .mockResolvedValueOnce({ success: true, data: makeUser('42', 'ryanfang95') })
            .mockResolvedValueOnce({ success: true, data: true });

        await officialSocialMediaProvider.follow('ryanfang95');

        expect(mocks.fetch.mock.calls.map((x) => x[0])).toEqual([
            '/api/twitter/username/ryanfang95',
            '/api/twitter/follow/42',
        ]);
    });
});
