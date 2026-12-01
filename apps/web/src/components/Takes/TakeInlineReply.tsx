'use client';

import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

import { InlineCompose } from '#/components/Compose/InlineCompose.js';
import { FireflyLensGate } from '#/components/Takes/FireflyLensGate.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface TakeInlineReplyProps {
    post: Post;
    /** The Take reply payload (`TAKE_REPLY_COMPOSE_OPTIONS`); publishes through the Firefly Lens account. */
    commentComposeOptions?: CommentComposeOptions;
}

/** The inline reply composer of a Take's detail page, behind the Firefly Lens account (`FireflyLensGate`). */
export const TakeInlineReply = memo(function TakeInlineReply({ post, commentComposeOptions }: TakeInlineReplyProps) {
    const openProps = useMemo<ComposeModalOpenProps>(
        () => ({
            type: 'reply',
            post,
            source: post.source,
            channel: post.channel,
            ...commentComposeOptions,
        }),
        [post, commentComposeOptions],
    );

    return (
        <FireflyLensGate>
            <InlineCompose isLogin openProps={openProps} placeholder={<Trans>Post your reply</Trans>} />
        </FireflyLensGate>
    );
});
