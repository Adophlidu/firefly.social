'use client';

import { useRouter } from '@bprogress/next';
import { cn } from '@dimensiondev/utils/cn';
import { motion } from 'framer-motion';
import { memo } from 'react';

import { PostBody } from '#/components/Posts/PostBody.js';
import { PostHeader } from '#/components/Posts/PostHeader.js';
import { getPostUrl } from '#/helpers/getPostUrl.js';
import { openWindow } from '#/helpers/openWindow.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface QuoteProps {
    post: Post;
    className?: string;
    isInCompose?: boolean;
    disableAnimate?: boolean;
}

export const Quote = memo<QuoteProps>(function Quote({ post, className = '', isInCompose, disableAnimate = false }) {
    const router = useRouter();
    return (
        <motion.article
            initial={!disableAnimate ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={cn('mt-3 cursor-pointer rounded-2xl border border-line p-3', className)}
            onClick={(event) => {
                event.stopPropagation();

                const selection = window.getSelection();
                if (selection && selection.toString().length !== 0) return;
                if (post.isTruthSocial) {
                    openWindow(post.permalink);
                    return;
                }

                router.push(getPostUrl(post));
            }}
        >
            <PostHeader post={post} isQuote />
            <PostBody
                isInCompose={isInCompose}
                post={post}
                isQuote
                disableAnimate={disableAnimate}
                disablePadding={post.isHidden || post.isEncrypted}
            />
        </motion.article>
    );
});
