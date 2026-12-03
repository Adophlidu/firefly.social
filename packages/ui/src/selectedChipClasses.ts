/**
 * WCAG-compliant selected chip classes with sufficient contrast in both light and dark modes.
 * Dark mode matches Tabs variant="solid" selected style (bg-main / text-primaryBottom).
 */
export const SELECTED_CHIP_CLASSES = 'bg-highlightSelected text-white dark:bg-main dark:text-primaryBottom';

/**
 * WCAG-compliant highlight solid classes without the ring, for badges and buttons
 * that use the highlight color as a solid fill (not selected state indicators).
 */
export const HIGHLIGHT_SOLID_CLASSES = 'bg-highlightSelected text-white dark:bg-lightHighlight dark:text-main';
