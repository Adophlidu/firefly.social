import { Box } from '#/styled-system/jsx/index.js';

import { C } from '#/fixtures/phonePreview/shared.js';

/** Small indeterminate spinner (uses the ff-spin keyframe). */
export function Spinner({
    size = 22,
    color = C.purple,
    track = C.hairline,
}: {
    size?: number;
    color?: string;
    track?: string;
}) {
    return (
        <Box
            animation="ff-spin 0.7s linear infinite"
            style={{
                width: size,
                height: size,
                borderRadius: '50%',
                border: `2.5px solid ${track}`,
                borderTopColor: color,
            }}
        />
    );
}
