'use client';

import { memo, useMemo } from 'react';

import type { MiniAppEntry } from '#/components/Frame/hooks/usePostMiniApps.js';
import { FrameLayout, isFrameEnabled } from '#/components/Frame/Layout.js';
import { FrameSwiper } from '#/components/Posts/FrameSwiper.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { getExpandedMiniAppKey, useExpandedMiniAppStore } from '#/store/useExpandedMiniAppStore.js';

interface CollapsedFramesProps {
    frames: MiniAppEntry[];
    post: Post;
}

/**
 * Feed stand-in for frame embeds. The entry lives in the action bar (Actions/MiniApp),
 * so the body renders nothing until a V1 frame is opened from there.
 */
export const CollapsedFrames = memo<CollapsedFramesProps>(function CollapsedFrames({ frames, post }) {
    const expanded = useExpandedMiniAppStore(
        (state) => !!state.expanded[getExpandedMiniAppKey(post.source, post.postId)],
    );
    const enabled = useMemo(() => frames.filter((x) => isFrameEnabled(x.frame)), [frames]);

    if (!expanded || !enabled.length) return null;

    return enabled.length > 1 ? (
        <FrameSwiper frames={enabled} post={post} />
    ) : (
        <FrameLayout frame={enabled[0].frame} post={post} />
    );
});
