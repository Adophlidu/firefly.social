/**
 * Shared layout grid system.
 *
 * These values are the single source of truth for the page's column grid. They
 * are consumed at runtime by {@link GridOverlay} (the press-`g` debug overlay)
 * and mirrored as literals by the `Container` recipe so Panda can statically
 * extract them. Keep the two in sync — `GRID_MAX_WIDTH` matches the styled
 * `maxW` token (1440px) and `GRID_MARGIN` matches the page's outer padding.
 */
export const GRID_COLUMNS = 12;
export const GRID_MAX_WIDTH = 1440; // px
export const GRID_GUTTER = 24; // px — gap between columns
export const GRID_MARGIN = 'clamp(24px, 5vw, 72px)'; // outer horizontal padding
export const GRID_BASELINE = 8; // px — vertical rhythm / baseline unit
/** Viewports below this width use the mobile hero layout (see `desktop` breakpoint in panda.config). */
export const DESKTOP_MIN_WIDTH = 920; // px
