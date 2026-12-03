// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { InlineComposeProps } from '#/components/Compose/InlineCompose.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const mocks = vi.hoisted(() => ({
    inlineProps: null as InlineComposeProps | null,
    profile: { profileId: 'fc-1', pfp: 'https://pfp' } as unknown,
    commentDisabled: false,
}));

vi.mock('#/components/Compose/InlineCompose.js', () => ({
    InlineCompose: (props: InlineComposeProps) => {
        mocks.inlineProps = props;
        return <i>inline-compose</i>;
    },
}));
vi.mock('#/hooks/useCurrentProfile.js', () => ({ useCurrentProfile: () => mocks.profile }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => true }));
vi.mock('#/hooks/useFireflyAccountAvatar.js', () => ({ useFireflyAccountAvatar: () => undefined }));
vi.mock('#/hooks/useDetailPostForActions.js', () => ({ useDetailPostForActions: () => ({ data: undefined }) }));
vi.mock('#/hooks/useCommentPost.js', () => ({
    useCommentPost: () => ({ visuallyDisabled: mocks.commentDisabled, onComment: vi.fn() }),
}));
vi.mock('@dimensiondev/ui/Avatar', () => ({ Avatar: () => null }));
vi.mock('@lingui/react/macro', () => ({ Trans: ({ children }: { children: ReactNode }) => children }));

const { QuickReply } = await import('#/components/Actions/QuickReply.js');

const post = { postId: '0xabc', source: 'Farcaster', channel: undefined } as unknown as Post;

afterEach(() => {
    cleanup();
    mocks.inlineProps = null;
    mocks.profile = { profileId: 'fc-1', pfp: 'https://pfp' };
    mocks.commentDisabled = false;
});

describe('QuickReply', () => {
    test('inline: the composer replies to the post from the account on its platform', () => {
        render(<QuickReply inline source={post.source} post={post} />);
        expect(mocks.inlineProps?.isLogin).toBe(true);
        expect(mocks.inlineProps?.openProps).toMatchObject({ type: 'reply', post, source: 'Farcaster' });
    });

    test('inline: a restricted reply keeps the panel', () => {
        mocks.commentDisabled = true;
        render(<QuickReply inline source={post.source} post={post} />);
        expect(mocks.inlineProps).toBeNull();
        expect(screen.getByText('Post your reply')).toBeTruthy();
    });

    test('without inline the panel stays', () => {
        render(<QuickReply source={post.source} post={post} />);
        expect(mocks.inlineProps).toBeNull();
        expect(screen.getByText('Post your reply')).toBeTruthy();
    });

    test('nothing without an account on the platform', () => {
        mocks.profile = null;
        const { container } = render(<QuickReply inline source={post.source} post={post} />);
        expect(container.innerHTML).toBe('');
    });
});
