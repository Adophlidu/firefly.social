'use client';

import { memo } from 'react';

import { LegacyCommentBodyFooter } from '#/components/Posts/LegacyCommentBodyFooter.js';
import { PlainCommentCell } from '#/components/Posts/PlainCommentCell.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export interface LegacyCommentTimelineCellProps {
    disableAnimate?: boolean;
    post: Post;
}

/**
 * Home "World Cup" timeline variant of the plain comment cell for legacy comments: the comment with
 * the reused match card embedded in the post body, above the action bar — so the
 * card reads as part of the comment and deep-links to the event detail page. The
 * footer (position pill + sport/event card) is shared with the post-detail page
 * via `LegacyCommentBodyFooter`, so the two surfaces render identically.
 */
export const LegacyCommentTimelineCell = memo(function LegacyCommentTimelineCell({
    disableAnimate,
    post,
}: LegacyCommentTimelineCellProps) {
    return (
        <PlainCommentCell
            disableAnimate={disableAnimate}
            post={post}
            bodyFooter={<LegacyCommentBodyFooter post={post} />}
        />
    );
});
