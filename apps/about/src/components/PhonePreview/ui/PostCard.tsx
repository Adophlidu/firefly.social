import { CommentIcon } from '@dimensiondev/icons/CommentIcon';
import { HeartIcon } from '@dimensiondev/icons/HeartIcon';
import { RepostIcon } from '@dimensiondev/icons/RepostIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';

import { AuthorRow } from '#/components/PhonePreview/ui/AuthorRow.js';
import { OgCard } from '#/components/PhonePreview/ui/OgCard.js';
import { PostImages } from '#/components/PhonePreview/ui/PostImages.js';
import type { FeedPost } from '#/fixtures/phonePreview/flowA.js';
import { C } from '#/fixtures/phonePreview/shared.js';
import { Box, Flex } from '#/styled-system/jsx/index.js';

function Stat({ icon, count }: { icon: React.ReactNode; count?: number }) {
    return (
        <Flex align="center" gap="6px">
            {icon}
            {count !== undefined && count > 0 && <span style={{ fontSize: 12.5 }}>{count}</span>}
        </Flex>
    );
}

const URL_RE = /(https?:\/\/[^\s]+)/g;

/** Render body text with any URLs styled as links. */
function PostBody({ text }: { text: string }) {
    const parts = text.split(URL_RE);
    return (
        <p style={{ fontSize: 14, lineHeight: 1.4, color: C.textMain, margin: '12px 0' }}>
            {parts.map((part, i) =>
                part.startsWith('http') ? (
                    <span key={i} style={{ color: '#6aa3ff' }}>
                        {part.replace(/^https?:\/\//, '')}
                    </span>
                ) : (
                    <span key={i}>{part}</span>
                ),
            )}
        </p>
    );
}

/**
 * Flow A1 — a cross-platform post, optionally with an embedded Firefly
 * price-alert widget. When `onOpen` is set the card is tappable to open the
 * post detail page; the notification widget stops propagation so it can still
 * toggle without navigating.
 */
export function PostCard({ post, onOpen, dataDemo }: { post: FeedPost; onOpen?: () => void; dataDemo?: string }) {
    return (
        <Box
            onClick={onOpen}
            data-demo={dataDemo}
            style={{
                background: C.surface,
                border: `1px solid ${C.hairline}`,
                borderRadius: 16,
                padding: 14,
                cursor: onOpen ? 'pointer' : 'default',
            }}
        >
            <AuthorRow author={post.author} timestamp={post.timestamp} sourcePlatform={post.author.platform} />

            <PostBody text={post.body} />

            {post.images ? (
                <Box mb="10px">
                    <PostImages images={post.images} />
                </Box>
            ) : null}

            {post.link ? (
                <Box mb="10px">
                    <OgCard link={post.link} />
                </Box>
            ) : null}

            {/* action row */}
            <Flex align="center" gap="26px" mt="4px" style={{ color: C.textFaint }}>
                <Stat icon={<CommentIcon width={17} height={17} />} count={post.replies} />
                <Stat icon={<RepostIcon width={17} height={17} />} count={post.reposts} />
                <Stat icon={<HeartIcon width={17} height={17} />} count={post.likes} />
                <ShareIcon width={17} height={17} />
            </Flex>
        </Box>
    );
}
