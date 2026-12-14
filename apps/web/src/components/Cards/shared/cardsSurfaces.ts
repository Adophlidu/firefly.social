/**
 * The Cards surfaces from Figma (`cards-Light`, with `Cards-Dark` for the dark values). The pages sit
 * on a light gray, the blocks and cells on top of it are white, and the stat boxes inside them use
 * `surface/elevated`; in dark mode the page is black and the blocks a dark gray.
 */
export const CARDS_PAGE_BACKGROUND = 'bg-bg dark:bg-primaryBottom';

export const CARDS_BLOCK_BACKGROUND = 'bg-primaryBottom dark:bg-thirdBottom';

export const CARDS_STAT_BACKGROUND = 'bg-[#EAEDF0] dark:bg-lightBg';

/**
 * The Renaiss rainbow at full strength (renaiss.xyz draws its hovered card border and glow with it),
 * as a closed loop for the spinning border.
 */
export const CARDS_RAINBOW_CONIC_GRADIENT =
    'conic-gradient(from 0deg, #FFE96E, #FF6863, #FF579A, #6E68FF, #405DFF, #FFE96E)';
