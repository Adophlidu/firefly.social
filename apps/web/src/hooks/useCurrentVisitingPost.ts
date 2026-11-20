'use client';

import { useEffect } from 'react';

import { ValueRef } from '#/libs/ValueRef.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const currentVisitingPost = new ValueRef<Post | null>(null);

export function useUpdateCurrentVisitingPost(post: Post | null) {
    useEffect(() => {
        currentVisitingPost.value = post;
    }, [post]);
}
