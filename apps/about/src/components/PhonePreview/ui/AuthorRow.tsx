import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';

import { Avatar } from '#/components/PhonePreview/ui/Avatar.js';
import { PlatformBadge } from '#/components/PhonePreview/ui/PlatformBadge.js';
import { type Author, C, type Platform } from '#/fixtures/phonePreview/shared.js';
import { Flex } from '#/styled-system/jsx/index.js';

/**
 * Shared feed-card header: avatar · name (+verified) · platform/cross-post badge ·
 * handle · timestamp. Set `showPlatform` to badge the author's own network inline
 * (used in the Trades feed). Set `sourcePlatform` to pin the source-network logo
 * to the top-right corner (used on posts); otherwise a ⋯ menu shows there.
 */
export function AuthorRow({
    author,
    timestamp,
    showPlatform = false,
    sourcePlatform,
}: {
    author: Author;
    timestamp: string;
    showPlatform?: boolean;
    sourcePlatform?: Platform;
}) {
    return (
        <Flex align="center" gap="10px">
            <Avatar author={author} size={40} />
            <Flex direction="column" flex="1" minW="0" gap="1px">
                <Flex align="center" gap="5px">
                    <span
                        style={{
                            fontSize: 14.5,
                            fontWeight: 700,
                            color: C.textMain,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                        }}
                    >
                        {author.displayName}
                    </span>
                    {showPlatform ? <PlatformBadge platform={author.platform} size={12} /> : null}
                    {author.verified ? (
                        <span
                            style={{
                                display: 'inline-flex',
                                width: 14,
                                height: 14,
                                borderRadius: '50%',
                                background: C.polymarket,
                                color: '#fff',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                            }}
                        >
                            <CheckIcon width={9} height={9} />
                        </span>
                    ) : null}
                    {author.crossPostPlatform ? <PlatformBadge platform={author.crossPostPlatform} size={12} /> : null}
                </Flex>
                <Flex align="center" gap="6px" style={{ fontSize: 12.5, color: C.textMuted }}>
                    {author.handle ? <span>{author.handle}</span> : null}
                    {/* on posts the time moves to the top-right beside the platform icon */}
                    {!sourcePlatform && (
                        <>
                            <span>·</span>
                            <span>{timestamp}</span>
                        </>
                    )}
                </Flex>
            </Flex>
            {sourcePlatform ? (
                <Flex align="center" gap="7px" alignSelf="flex-start" style={{ color: C.textFaint }}>
                    <span style={{ fontSize: 12.5 }}>{timestamp}</span>
                    <PlatformBadge platform={sourcePlatform} size={16} />
                    <MoreIcon width={16} height={16} />
                </Flex>
            ) : (
                <span style={{ color: C.textFaint, alignSelf: 'flex-start', lineHeight: 0 }}>
                    <MoreIcon width={18} height={18} />
                </span>
            )}
        </Flex>
    );
}
