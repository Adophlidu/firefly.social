import { styled } from '#/styled-system/jsx/index.js';

/**
 * Centered max-width wrapper that establishes the page's grid margins. Every
 * top-level section renders its content inside a Container so the left/right
 * edges line up with the column grid shown by the press-`g` overlay.
 *
 * NOTE: the literal values below mirror `GRID_MAX_WIDTH` (1440) and
 * `GRID_MARGIN` in `@/constants/layout`. They are inlined here so Panda can
 * statically extract the styles — keep them in sync with that file.
 */
export const Container = styled('div', {
    base: {
        width: '100%',
        maxWidth: '1440px',
        marginInline: 'auto',
        paddingInline: 'clamp(24px, 5vw, 72px)',
    },
});
