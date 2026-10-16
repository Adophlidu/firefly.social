import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';

import { Avatar } from '#/components/PhonePreview/ui/Avatar.js';
import { PlatformBadge } from '#/components/PhonePreview/ui/PlatformBadge.js';
import { SEARCH_FIXTURE } from '#/fixtures/phonePreview/appScreens.js';
import { C } from '#/fixtures/phonePreview/shared.js';
import { Box, Flex } from '#/styled-system/jsx/index.js';

/** Search tab: input + trending people and markets (docs/FLOWS.md app shell). */
export function SearchScreen() {
    return (
        <Box style={{ padding: '8px 12px 24px' }}>
            <Flex
                align="center"
                gap="8px"
                animation="ff-rise 0.4s cubic-bezier(0.16,1,0.3,1) both"
                style={{
                    background: C.surface,
                    border: `1px solid ${C.hairline}`,
                    borderRadius: 12,
                    padding: '10px 12px',
                    color: C.textFaint,
                }}
            >
                <SearchIcon width={17} height={17} />
                <span style={{ fontSize: 13.5 }}>{SEARCH_FIXTURE.placeholder}</span>
            </Flex>

            <span
                style={{ fontSize: 13, fontWeight: 700, color: C.textMuted, padding: '14px 4px 6px', display: 'block' }}
            >
                Trending
            </span>
            <Flex direction="column">
                {SEARCH_FIXTURE.trending.map((item, i) => (
                    <Flex
                        key={i}
                        align="center"
                        gap="10px"
                        animation="ff-rise 0.4s cubic-bezier(0.16,1,0.3,1) both"
                        style={{
                            padding: '10px 4px',
                            borderBottom: `1px solid ${C.hairline}`,
                            animationDelay: `${i * 70}ms`,
                        }}
                    >
                        {item.kind === 'person' ? (
                            <>
                                <Avatar author={item.profile} size={34} />
                                <Flex direction="column" flex="1" minW="0">
                                    <Flex align="center" gap="5px">
                                        <span style={{ fontSize: 13.5, fontWeight: 700, color: C.textMain }}>
                                            {item.profile.displayName}
                                        </span>
                                        <PlatformBadge platform={item.profile.platform} size={11} />
                                    </Flex>
                                    <span style={{ fontSize: 12, color: C.textFaint }}>{item.profile.handle}</span>
                                </Flex>
                            </>
                        ) : (
                            <>
                                <Flex
                                    align="center"
                                    justify="center"
                                    style={{ width: 34, height: 34, borderRadius: 8, background: C.surfaceRaised }}
                                >
                                    📊
                                </Flex>
                                <span style={{ fontSize: 13.5, fontWeight: 600, color: C.textMain, flex: 1 }}>
                                    {item.label}
                                </span>
                            </>
                        )}
                        <span style={{ color: C.textFaint }}>
                            <ChevronRightIcon width={16} height={16} />
                        </span>
                    </Flex>
                ))}
            </Flex>
        </Box>
    );
}
