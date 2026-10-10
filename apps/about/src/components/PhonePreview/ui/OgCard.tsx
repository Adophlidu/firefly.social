import type { LinkPreview } from '#/fixtures/phonePreview/flowA.js';
import { C } from '#/fixtures/phonePreview/shared.js';
import { Box, Flex } from '#/styled-system/jsx/index.js';

/** Open-graph link preview card shown under a post body (title · domain · thumbnail). */
export function OgCard({ link }: { link: LinkPreview }) {
    return (
        <Flex
            align="center"
            style={{
                border: `1px solid ${C.hairline}`,
                borderRadius: 14,
                overflow: 'hidden',
                background: 'rgba(255,255,255,0.03)',
            }}
        >
            <Box flex="1" minW="0" style={{ padding: '12px 14px' }}>
                <div
                    style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: C.textMain,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                    }}
                >
                    {link.title}
                </div>
                <div style={{ fontSize: 12.5, color: C.textFaint, marginTop: 3 }}>{link.domain}</div>
            </Box>
            <Box
                flexShrink="0"
                style={{
                    position: 'relative',
                    width: 76,
                    alignSelf: 'stretch',
                    minHeight: 64,
                    background: 'linear-gradient(135deg,#7c6bff,#e84bd6)',
                }}
            >
                {link.image ? (
                    <img
                        src={link.image}
                        alt=""
                        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
                        }}
                    />
                ) : null}
            </Box>
        </Flex>
    );
}
