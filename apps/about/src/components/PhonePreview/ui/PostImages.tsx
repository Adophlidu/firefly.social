import { Box } from '#/styled-system/jsx/index.js';

import { C } from '#/fixtures/phonePreview/shared.js';
import type { PostImage } from '#/fixtures/phonePreview/flowA.js';

const PLACEHOLDERS = [
    'linear-gradient(135deg,#7c6bff,#3b2fb0)',
    'linear-gradient(135deg,#e84bd6,#7a1f74)',
    'linear-gradient(135deg,#0ea5e9,#075985)',
    'linear-gradient(135deg,#f97316,#b45309)',
];

function Cell({ image, index, style }: { image: PostImage; index: number; style?: React.CSSProperties }) {
    return (
        <Box style={{ position: 'relative', background: PLACEHOLDERS[index % PLACEHOLDERS.length], ...style }}>
            <img
                src={image.src}
                alt={image.alt}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                onError={(e) => {
                    // hide a broken/not-yet-generated image so the gradient tile shows
                    (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
                }}
            />
        </Box>
    );
}

/** Up to 4 post images, arranged in a social-style grid (1 / 2 / 3-tall-left / 2×2). */
export function PostImages({ images }: { images: PostImage[] }) {
    const imgs = images.slice(0, 4);
    const n = imgs.length;
    if (n === 0) return null;

    const base: React.CSSProperties = {
        display: 'grid',
        gap: 3,
        borderRadius: 14,
        overflow: 'hidden',
        border: `1px solid ${C.hairline}`,
    };

    if (n === 1) {
        return (
            <Box style={{ ...base, gridTemplateColumns: '1fr' }}>
                <Cell image={imgs[0]} index={0} style={{ aspectRatio: '16 / 9' }} />
            </Box>
        );
    }
    if (n === 2) {
        return (
            <Box style={{ ...base, gridTemplateColumns: '1fr 1fr', height: 168 }}>
                {imgs.map((im, i) => (
                    <Cell key={i} image={im} index={i} />
                ))}
            </Box>
        );
    }
    if (n === 3) {
        return (
            <Box style={{ ...base, gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', height: 200 }}>
                <Cell image={imgs[0]} index={0} style={{ gridRow: '1 / 3' }} />
                <Cell image={imgs[1]} index={1} />
                <Cell image={imgs[2]} index={2} />
            </Box>
        );
    }
    return (
        <Box style={{ ...base, gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', height: 220 }}>
            {imgs.map((im, i) => (
                <Cell key={i} image={im} index={i} />
            ))}
        </Box>
    );
}
