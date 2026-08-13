'use client';

import { useBodyLock } from '@dimensiondev/hooks/useBodyLock';
import { useLayoutEffect } from 'react';

import { PostDetailChannel } from '#/components/Posts/PostDetailChannel.js';
import { PostDetailPost } from '#/components/Posts/PostDetailPost.js';
import { getPostNavigationSnapshot } from '#/helpers/postNavigationSnapshot.js';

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
                <PostDetailPost post={post} />
            </article>
        );
    }

    return (
        <div className="max-h-svh animate-pulse overflow-y-hidden border-b-0 px-3 py-2 md:px-4 md:py-3">
            <div className="grid grid-cols-[40px_1fr] gap-3">
                <div className="size-10 rounded-full bg-bg" />
                <div>
                    <div className="mt-1 h-3 w-full max-w-28 rounded bg-bg" />
                    <div className="mt-2 h-3 w-full max-w-20 rounded bg-bg" />
                </div>
            </div>
            <div className="mt-4 space-y-4">
                <div className="h-3 w-full rounded bg-bg" />
                <div className="h-3 w-full rounded bg-bg" />
                <div className="h-3 w-3/4 rounded bg-bg" />
                <div className="aspect-square w-full rounded-lg bg-bg" />
            </div>
        </div>
    );
}
