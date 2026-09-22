import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { tipsOnClick } = vi.hoisted(() => ({ tipsOnClick: vi.fn<() => void>() }));

vi.mock('wagmi', () => ({ useEnsName: () => ({ data: null }) }));
vi.mock('@dimensiondev/web3/utils/isValidAddress', () => ({ isValidAddressEthereum: () => true }));
vi.mock('@tanstack/react-query', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@tanstack/react-query')>()),
    useQuery: () => ({ data: undefined, isLoading: false }),
}));
vi.mock('#/components/Actions/Bookmark.js', () => ({ Bookmark: () => null }));
vi.mock('#/components/Actions/LikeButton.js', () => ({ LikeButton: () => null }));
vi.mock('#/components/Actions/ShareAction.js', () => ({ ShareAction: () => null }));
vi.mock('#/components/Tips/index.js', () => ({
    Tips: ({ onClick }: { onClick?: () => void }) => {
        tipsOnClick.mockImplementation(onClick ?? (() => undefined));
        return createElement('button', null, 'Tip');
    },
}));
vi.mock('#/helpers/getArticleUrl.js', () => ({ getArticleUrl: () => '/article/test' }));
vi.mock('#/hooks/useEnsName.js', () => ({ useEnsName: () => ({ data: null }) }));
vi.mock('#/hooks/useFireflyIdentity.js', () => ({
    useFireflyIdentity: () => ({ id: '0x0000000000000000000000000000000000000001', source: 'Wallet' }),
}));
vi.mock('#/hooks/useShareUrl.js', () => ({ useShareUrl: (url: string) => url }));
vi.mock('#/hooks/useShortShareUrl.js', () => ({ useShortShareUrl: () => ({ register: vi.fn() }) }));
vi.mock('#/hooks/useToggleArticleBookmark.js', () => ({
    useToggleArticleBookmark: () => ({ isPending: false, mutate: vi.fn() }),
}));
vi.mock('#/hooks/useToggleSnapshotBookmark.js', () => ({
    useToggleSnapshotBookmark: () => ({ isPending: false, mutate: vi.fn() }),
}));
vi.mock('#/providers/telemetry/captureClickEvent.js', () => ({ captureArticleShareClickEvent: vi.fn() }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: () => ({ currentProfileSession: null }),
}));

import { ArticleActions } from '#/components/Article/ArticleActions.js';
import { SnapshotActions } from '#/components/Snapshot/SnapshotActions.js';
import type { SnapshotActivity } from '#/providers/snapshot/type.js';
import type { Article } from '#/providers/types/Article.js';

const author = {
    avatar: '',
    handle: 'author',
    id: '0x0000000000000000000000000000000000000001',
    info: { ethAddress: '0x0000000000000000000000000000000000000001' },
    isFollowing: false,
    isMuted: false,
};

describe('activity actions SSR', () => {
    beforeEach(() => {
        tipsOnClick.mockReset();
    });

    test('does not resolve the browser close global while rendering Snapshot actions', () => {
        const activity = { author, hasBookmarked: false } as unknown as SnapshotActivity;

        expect(() =>
            renderToStaticMarkup(createElement(SnapshotActions, { activity, link: 'https://snapshot.box' })),
        ).not.toThrow();
        expect(tipsOnClick.getMockImplementation()).toEqual(expect.any(Function));
    });

    test('does not resolve the browser close global while rendering Article actions', () => {
        const article = {
            author,
            hasBookmarked: false,
            id: 'article-1',
            platform: 'paragraph',
        } as Article;

        expect(() => renderToStaticMarkup(createElement(ArticleActions, { article }))).not.toThrow();
        expect(tipsOnClick.getMockImplementation()).toEqual(expect.any(Function));
    });
});
