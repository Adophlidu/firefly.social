/**
 * WCAG-compliant selected chip classes with sufficient contrast in both light and dark modes.
 * Includes a ring in dark mode for non-color visual differentiation (WCAG 1.4.11).
 */
export const SELECTED_CHIP_CLASSES =
    'bg-highlightSelected text-white dark:bg-lightHighlight dark:text-main dark:ring-1 dark:ring-inset dark:ring-main';

/**
 * WCAG-compliant highlight solid classes without the ring, for badges and buttons
 * that use the highlight color as a solid fill (not selected state indicators).
 */
export const HIGHLIGHT_SOLID_CLASSES = 'bg-highlightSelected text-white dark:bg-lightHighlight dark:text-main';
