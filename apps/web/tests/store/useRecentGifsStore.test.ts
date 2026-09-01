/// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { useRecentGifsStoreBase } from '#/store/useRecentGifsStore.js';
import type { PickedGif } from '#/types/gif.js';

const ACCOUNT = 'profile-1';
const OTHER_ACCOUNT = 'profile-2';

function createGif(id: string) {
    return { id, title: `gif ${id}` } as unknown as PickedGif;
}

function getRecents(accountId: string) {
    return (useRecentGifsStoreBase.getState().recentGifs[accountId] ?? []).map((gif) => gif.id);
}

describe('useRecentGifsStore', () => {
    beforeEach(() => {
        useRecentGifsStoreBase.setState({ recentGifs: {} });
    });

    it('puts the newest pick first', () => {
        const { addRecentGif } = useRecentGifsStoreBase.getState();

        addRecentGif(ACCOUNT, createGif('a'));
        addRecentGif(ACCOUNT, createGif('b'));

        expect(getRecents(ACCOUNT)).toEqual(['b', 'a']);
    });

    it('moves a re-picked gif back to the front instead of duplicating it', () => {
        const { addRecentGif } = useRecentGifsStoreBase.getState();

        addRecentGif(ACCOUNT, createGif('a'));
        addRecentGif(ACCOUNT, createGif('b'));
        addRecentGif(ACCOUNT, createGif('a'));

        expect(getRecents(ACCOUNT)).toEqual(['a', 'b']);
    });

    it('keeps at most 20 gifs', () => {
        const { addRecentGif } = useRecentGifsStoreBase.getState();

        for (let i = 0; i < 25; i += 1) addRecentGif(ACCOUNT, createGif(String(i)));

        const recents = getRecents(ACCOUNT);
        expect(recents).toHaveLength(20);
        expect(recents[0]).toBe('24');
        expect(recents.at(-1)).toBe('5');
    });

    it('keeps each account separate', () => {
        const { addRecentGif } = useRecentGifsStoreBase.getState();

        addRecentGif(ACCOUNT, createGif('a'));
        addRecentGif(OTHER_ACCOUNT, createGif('b'));

        expect(getRecents(ACCOUNT)).toEqual(['a']);
        expect(getRecents(OTHER_ACCOUNT)).toEqual(['b']);
    });
});
