'use client';

import { useBodyLock } from '@dimensiondev/hooks/useBodyLock';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { useLayoutEffect } from 'react';

import { PostDetailChannel } from '#/components/Posts/PostDetailChannel.js';
import { PostDetailPost } from '#/components/Posts/PostDetailPost.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { getPostNavigationSnapshot } from '#/helpers/postNavigationSnapshot.js';
import { readTakeDetailContext } from '#/helpers/takes/take.js';

export default function LoadingPage() {
    const post = getPostNavigationSnapshot();

    useLayoutEffect(() => {
        window.scrollTo(0, 0);
    }, []);
    useBodyLock(!post);

    if (post) {
        return (
            <article className="min-h-svh pb-20 md:pb-0">
                <PostDetailChannel post={post} />
                <PostDetailPost post={post} takeContext={readTakeDetailContext(post, FEATURE_FLAGS.takes)} />
            </article>
        );
    }

    return (
        <div className="max-h-svh overflow-y-hidden border-b-0 px-3 py-2 md:px-4 md:py-3">
            <div className="grid grid-cols-[40px_1fr] gap-3">
                <Skeleton className="size-10 rounded-full" />
                <div>
                    <Skeleton className="mt-1 h-3 w-full max-w-28 rounded" />
                    <Skeleton className="mt-2 h-3 w-full max-w-20 rounded" />
                </div>
            </div>
            <div className="mt-4 space-y-4">
                <Skeleton className="h-3 w-full rounded" />
                <Skeleton className="h-3 w-full rounded" />
                <Skeleton className="h-3 w-3/4 rounded" />
                <Skeleton className="aspect-square w-full rounded-lg" />
            </div>
        </div>
    );
}
