import type { ReactNode } from 'react';

import { Box } from '#/styled-system/jsx/index.js';

/**
 * Entrance wrapper: rises + fades its child into place. Pass the list `index`
 * for a staggered cascade. Replays whenever the screen (re)mounts, e.g. on tab
 * switch — so lists "show up" in animation.
 */
export function Rise({ index = 0, children }: { index?: number; children: ReactNode }) {
    return (
        <Box animation="ff-rise 0.4s cubic-bezier(0.16,1,0.3,1) both" style={{ animationDelay: `${index * 70}ms` }}>
            {children}
        </Box>
    );
}
