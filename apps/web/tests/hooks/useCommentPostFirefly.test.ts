import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    permission: vi.fn(),
    compose: vi.fn(),
    warning: vi.fn(),
    query: vi.fn(),
    login: vi.fn(),
}));
vi.mock('react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('react')>()),
    useCallback: (fn: unknown) => fn,
}));
vi.mock('@tanstack/react-query', () => ({ useQuery: mocks.query }));
vi.mock('#/controllers/openComposeModal.js', () => ({ openComposeModal: mocks.compose }));
vi.mock('#/controllers/openLoginModal.js', () => ({ openLoginModalWithGuard: mocks.login }));
vi.mock('#/helpers/canReplyToPost.js', () => ({ canReplyToPost: vi.fn() }));
vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueErrorMessage: vi.fn(), enqueueWarningMessage: mocks.warning }));
vi.mock('#/helpers/resolveMessageForCommentDisabled.js', () => ({
    resolveMessageForCommentDisabled: () => ({ message: 'Restricted', type: 'restricted' }),
}));
vi.mock('#/helpers/openUrl.js', () => ({ openUrl: vi.fn() }));
vi.mock('#/hooks/useCurrentProfile.js', () => ({ useCurrentProfile: () => null }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => true }));
vi.mock('#/hooks/useAnonymousPostAvailability.js', () => ({
    useAnonymousPostAvailability: () => ({ canPost: false, sources: [] }),
}));
vi.mock('#/store/useJoinedChannelStore.js', () => ({ useHasJoinedChannel: () => false }));
vi.mock('#/providers/firefly-lens/canReplyToFireflyLensPost.js', () => ({
    canReplyToFireflyLensPost: mocks.permission,
}));

import { useCommentPost } from '#/hooks/useCommentPost.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const post = { source: Source.Lens, postId: 'post', author: { handle: 'author' }, canComment: false } as Post;
const options = { useFireflyLensAccount: true, lpt1Tags: [] };

beforeEach(() => {
    vi.resetAllMocks();
    mocks.query.mockReturnValue({ data: false });
});

describe('Firefly reply composer', () => {
    it('uses Firefly permission even without a personal Lens account', async () => {
        mocks.permission.mockResolvedValue(true);
        const result = useCommentPost(post, false, options);
        await result.onComment();
        expect(mocks.permission).toHaveBeenCalledWith('post');
        expect(mocks.query.mock.calls[0][0].enabled).toBe(false);
        expect(mocks.compose).toHaveBeenCalledWith(expect.objectContaining({ type: 'reply', ...options }));
        expect(mocks.login).not.toHaveBeenCalled();
    });

    it('does not open the composer when the Firefly account is restricted', async () => {
        mocks.permission.mockResolvedValue(false);
        await useCommentPost(post, false, options).onComment();
        expect(mocks.compose).not.toHaveBeenCalled();
        expect(mocks.warning).toHaveBeenCalled();
    });

    it('keeps ordinary Lens replies on the ordinary login path', async () => {
        await useCommentPost(post, false, { lpt1Tags: ['lpt1', 'lpt1/app/firefly'] }).onComment();
        expect(mocks.permission).not.toHaveBeenCalled();
        expect(mocks.login).toHaveBeenCalled();
    });
});
