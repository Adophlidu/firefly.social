import { Section } from '@dimensiondev/ui/Section';
import { memo } from 'react';

import { ChannelInfo } from '#/components/Channel/ChannelInfo.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface PostDetailChannelProps {
    post: Post;
}

export const PostDetailChannel = memo<PostDetailChannelProps>(function PostDetailChannel({ post }) {
    if (!post.channel?.name) return null;

    return (
        <Section title="Post Channel">
            <ChannelInfo channel={post.channel} source={post.source} className="border-b border-line p-3" />
        </Section>
    );
});
