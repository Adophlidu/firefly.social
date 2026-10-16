import { BookmarkIcon } from '@dimensiondev/icons/BookmarkIcon';
import { HeartIcon } from '@dimensiondev/icons/HeartIcon';

import { AuthorRow } from '#/components/PhonePreview/ui/AuthorRow.js';
import { Rise } from '#/components/PhonePreview/ui/Rise.js';
import { LONG_POSTS } from '#/fixtures/phonePreview/longPost.js';
import { C } from '#/fixtures/phonePreview/shared.js';
import { Box, Flex } from '#/styled-system/jsx/index.js';

/** Long Post feed — long-form articles. Static (no demo). */
export function LongPostScreen() {
    return (
        <Flex direction="column" gap="14px" style={{ padding: '0 12px 24px' }}>
            {LONG_POSTS.map((post, i) => (
                <Rise key={post.id} index={i}>
                    <Box
                        style={{
                            background: C.surface,
                            border: `1px solid ${C.hairline}`,
                            borderRadius: 16,
                            overflow: 'hidden',
                        }}
                    >
                        {/* cover */}
                        <Flex
                            align="flex-end"
                            style={{
                                height: 96,
                                padding: 14,
                                background: `linear-gradient(135deg, ${post.coverGradient[0]}, ${post.coverGradient[1]})`,
                            }}
                        >
                            <span
                                style={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    color: '#fff',
                                    background: 'rgba(0,0,0,0.35)',
                                    padding: '3px 8px',
                                    borderRadius: 999,
                                }}
                            >
                                {post.readMins} min read
                            </span>
                        </Flex>

                        <Box style={{ padding: 14 }}>
                            <h3
                                style={{
                                    fontSize: 17,
                                    fontWeight: 800,
                                    color: C.textMain,
                                    lineHeight: 1.25,
                                    margin: 0,
                                }}
                            >
                                {post.title}
                            </h3>
                            <p style={{ fontSize: 13.5, color: C.textMuted, lineHeight: 1.45, margin: '8px 0 12px' }}>
                                {post.excerpt}
                            </p>

                            <AuthorRow author={post.author} timestamp={post.timestamp} showPlatform />

                            <Flex align="center" gap="18px" mt="12px" style={{ color: C.textFaint, fontSize: 12.5 }}>
                                <Flex align="center" gap="6px">
                                    <HeartIcon width={16} height={16} />
                                    {post.likes.toLocaleString()}
                                </Flex>
                                <Flex align="center" gap="6px">
                                    <BookmarkIcon width={16} height={16} />
                                    {post.collects} collected
                                </Flex>
                                <span style={{ marginLeft: 'auto', color: '#6aa3ff', fontWeight: 700 }}>Read more</span>
                            </Flex>
                        </Box>
                    </Box>
                </Rise>
            ))}
        </Flex>
    );
}
