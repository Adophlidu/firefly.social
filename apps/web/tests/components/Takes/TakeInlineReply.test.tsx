// @vitest-environment jsdom

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import type { InlineComposeProps } from '#/components/Compose/InlineCompose.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const mocks = vi.hoisted(() => ({
    fireflyLensProfile: null as { profileId: string } | null,
    inlineProps: null as InlineComposeProps | null,
}));

vi.mock('#/components/Compose/InlineCompose.js', () => ({
    InlineCompose: (props: InlineComposeProps) => {
        mocks.inlineProps = props;
        return null;
    },
}));
vi.mock('#/hooks/useFireflyLensProfile.js', () => ({ useFireflyLensProfile: () => mocks.fireflyLensProfile }));

const { TakeInlineReply } = await import('#/components/Takes/TakeInlineReply.js');

const post = { postId: '0xabc', source: 'Lens', channel: undefined } as unknown as Post;

afterEach(() => {
    cleanup();
    mocks.inlineProps = null;
});

describe('TakeInlineReply', () => {
    test('without the Firefly Lens account nothing is rendered', () => {
        mocks.fireflyLensProfile = null;
        render(<TakeInlineReply post={post} commentComposeOptions={{ useFireflyLensAccount: true }} />);
        expect(mocks.inlineProps).toBeNull();
    });

    test('with the account the composer replies to the Take through it', () => {
        mocks.fireflyLensProfile = { profileId: '0x01' };
        render(
            <TakeInlineReply
                post={post}
                commentComposeOptions={{ useFireflyLensAccount: true, composeKind: 'take-reply', lockThread: true }}
            />,
        );
        expect(mocks.inlineProps?.isLogin).toBe(true);
        expect(mocks.inlineProps?.openProps).toMatchObject({
            type: 'reply',
            post,
            source: 'Lens',
            useFireflyLensAccount: true,
            composeKind: 'take-reply',
            lockThread: true,
        });
    });
});
