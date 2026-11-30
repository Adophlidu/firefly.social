/**
 * Shared Tailwind theme steps that are not colors. App configs spread these
 * into `theme.extend` and keep only app-local keys (wallet's `menu` fallback,
 * for example).
 *
 * Font sizes are bare lengths, with no line-height, so they match the
 * `text-[Npx]` utilities they replace. A line-height on the token would
 * override a paired `leading-*`.
 *
 * 10px (`micro`) and 11px (`caption`) stay separate: collapsing them would
 * change the rendered size. `rounded-[10px]`, `[18px]` and `[20px]` are not
 * on the default radius scale and are left as arbitrary values.
 */
module.exports = {
    fontSize: {
        // 10px
        micro: '0.625rem',
        // 11px
        caption: '0.6875rem',
        // 13px, between text-xs (12px) and text-sm (14px)
        small: '0.8125rem',
        // 15px, between text-sm (14px) and text-base (16px)
        medium: '0.9375rem',
    },
    opacity: {
        // Fades an illustration as one layer, so overlapping strokes keep one tone.
        illustration: 'var(--illustration-opacity, 1)',
    },
    zIndex: {
        dropdown: 'var(--z-dropdown, 1000)',
        toast: 'var(--z-toast, 999999)',
        overlay: 'var(--z-overlay, 999999998)',
    },
};
