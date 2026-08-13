'use client';

import { PageRoute } from '@dimensiondev/enums';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { useEffect } from 'react';

import { usePathname } from '#/esm/navigation.js';
import { useValueRef } from '#/hooks/useValueRef.js';
import { ValueRef } from '#/libs/ValueRef.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const currentVisitingPost = new ValueRef<Post | null>(null);

export function useUpdateCurrentVisitingPost(post: Post | null) {
    useEffect(() => {
        currentVisitingPost.value = post;
    }, [post]);
}

export function useCurrentVisitingPost() {
    const pathname = usePathname();
    const isPostPage = isRoutePathname(pathname, PageRoute.PostDetail, true);
    const post = useValueRef(currentVisitingPost);
    return isPostPage && post ? post : null;
}
