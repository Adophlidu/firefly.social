import { Box, Flex, styled } from '#/styled-system/jsx/index.js';

const PLATFORMS = ['Farcaster', 'X', 'Bluesky', 'Lens', 'Polymarket', 'Snapshot', 'Paragraph'];
/** Repeat enough platform sets so each marquee half overflows any viewport width. */
const TRACKS_PER_HALF = 4;

function PlatformTrack({ trackKey }: { trackKey: string }) {
    return (
        <Flex flexShrink="0" gap="48px" pr="48px">
            {PLATFORMS.map((platform) => (
                <styled.span
                    key={`${trackKey}-${platform}`}
                    fontSize="18px"
                    fontWeight="300"
                    color="#c8bce4"
                    whiteSpace="nowrap"
                >
                    {platform}
                </styled.span>
            ))}
        </Flex>
    );
}

function MarqueeHalf({ halfKey, ariaHidden }: { halfKey: string; ariaHidden?: boolean }) {
    return (
        <Flex flexShrink="0" gap="0" aria-hidden={ariaHidden}>
            {Array.from({ length: TRACKS_PER_HALF }, (_, trackIndex) => (
                <PlatformTrack key={trackIndex} trackKey={`${halfKey}-${trackIndex}`} />
            ))}
        </Flex>
    );
}

/** Bottom-anchored infinite marquee listing the aggregated platforms. */
export function PlatformsMarquee() {
    return (
        <Box
            id="platforms"
            position="absolute"
            bottom="0"
            left="0"
            right="0"
            zIndex="4"
            // the marquee is pinned to the bottom of the full-height hero, so a
            // normal anchor jump would scroll it to the top of the viewport and
            // expose the empty space below. A viewport-sized scroll margin clamps
            // the jump to the top of the page, where the marquee is already visible.
            scrollMarginTop="100vh"
            display={{ base: 'none', desktop: 'block' }}
            borderTop="1px solid rgba(255,255,255,0.08)"
            overflow="hidden"
            style={{ background: '#08050f' }}
        >
            <Flex align="center" py="14px" pl="24px" pr="0">
                <styled.span
                    flexShrink="0"
                    fontFamily="mono"
                    fontSize="11px"
                    letterSpacing="0.08em"
                    color="#7a6e9c"
                    mr="24px"
                >
                    ONE FEED ACROSS
                </styled.span>
                <Box overflow="hidden" flex="1">
                    <Flex
                        w="max-content"
                        gap="0"
                        animation="ff-marquee 28s linear infinite"
                        style={{ willChange: 'transform' }}
                    >
                        <MarqueeHalf halfKey="a" />
                        <MarqueeHalf halfKey="b" ariaHidden />
                    </Flex>
                </Box>
            </Flex>
        </Box>
    );
}
