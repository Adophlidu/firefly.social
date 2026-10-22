import { getUnderlineTabClassName } from '@dimensiondev/ui/UnderlineTabs';

/**
 * Lives under `components/` rather than `constants/` because `tailwind.config.cjs` only
 * scans `components`, `hooks`, `modals` and `routes`: a class string parked anywhere else
 * is invisible to Tailwind and never reaches the stylesheet. The underline classes come
 * from `@dimensiondev/ui/UnderlineTabs`, which Tailwind scans as well.
 */

/** Underline tabs: the shared UnderlineTabs look in the neutral (main text colour) tone. */
export const UNDERLINE_TAB_LIST_CLASS_NAME = 'flex h-12 items-center -ml-3';

export const UNDERLINE_TAB_ITEM_CLASS_NAME = `${getUnderlineTabClassName({ active: 'data-state', branded: false, size: 'md' })} focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40`;

/** The Buy / Sell side switch on a bet: a bold text toggle, not navigation. */
export const BOLD_TAB_LIST_CLASS_NAME = 'inline-flex items-center justify-center space-x-3';

export const BOLD_TAB_ITEM_CLASS_NAME =
    'inline-flex items-center justify-center whitespace-nowrap transition-all focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 text-lg font-bold leading-6 text-third data-[state=active]:text-main';
