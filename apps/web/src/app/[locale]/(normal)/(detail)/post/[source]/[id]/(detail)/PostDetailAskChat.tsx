'use client';

import type { SocialSourceInURL, SourceInURL } from '@dimensiondev/enums';
import { resolveSocialSource } from '@dimensiondev/web3/resolvers/sourceInUrl';
import { skipToken, useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation.js';
import { memo } from 'react';

import { AskChatButton } from '#/components/AskChatButton.js';
import { TweetUnavailableError } from '#/constants/error.js';
import { isSocialSourceInUrl } from '#/helpers/isSource.js';
import { canAskChatAboutPost, postToChatClientTool } from '#/helpers/toChatClientTool.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/**
 * The "Ask Firefly AI" button in the post detail header. The header lives in
 * the (server) layout, so this reads the post the page already put in the
 * query cache (same key as `getPostDetailQuery`) and never fetches.
 */
export const PostDetailAskChat = memo(function PostDetailAskChat() {
    const params = useParams<{ source: string; id: string }>();
    const sourceInUrl = params.source as SourceInURL;
    const source = isSocialSourceInUrl(sourceInUrl) ? resolveSocialSource(sourceInUrl as SocialSourceInURL) : null;
    const { data: post } = useQuery<Post | null>({ queryKey: [source, 'post-detail', params.id], queryFn: skipToken });

    if (!source || !post || !canAskChatAboutPost(post)) return null;
    if (post.metadata.content?.content === TweetUnavailableError.message) return null;
    return <AskChatButton kind="post" className="ml-auto" getTool={() => postToChatClientTool(post)} />;
});
