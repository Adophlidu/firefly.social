/**
 * The Cards colours the wallet `ui-v2` tokens do not cover (Figma 1177:10555 / 1236:35701), in one
 * place. Class strings live under `components/` so Tailwind sees them (see `tabBarClassNames.ts`);
 * the tier palette and the offer-box gradient come from `@dimensiondev/renaiss/constants`.
 */

/** The Accept pill: `#6b56d6 → #ec4e9d`. */
export const CARDS_ACCEPT_BUTTON_CLASS_NAME = 'bg-gradient-to-r from-[#6B56D6] to-[#EC4E9D] text-white';

/** The `BBBV $325` pill: a 4% wash with a 25% ring, inverted in dark mode. */
export const CARDS_BBBV_PILL_CLASS_NAME = 'bg-black/[.04] ring-1 ring-black/25 dark:bg-white/[.04] dark:ring-white/25';

/** The History type tags. */
export const CARDS_HISTORY_PULL_TAG_CLASS_NAME = 'bg-[#4B4B4B] text-white';
export const CARDS_HISTORY_BUY_BACK_TAG_CLASS_NAME = 'bg-[#1E0C53] text-[#AD96FF]';
export const CARDS_HISTORY_GACHA_TAG_CLASS_NAME = 'text-white';
/** No Figma for the funding rows yet: a green and an amber tag in the Buy Back tag's style. */
export const CARDS_HISTORY_DEPOSIT_TAG_CLASS_NAME = 'bg-[#0B3B29] text-[#3DDC97]';
export const CARDS_HISTORY_WITHDRAW_TAG_CLASS_NAME = 'bg-[#3D2C0C] text-[#F5B54A]';
/** The rainbow behind the Gacha tag: the Renaiss gradient at 70% instead of 50%. */
export const CARDS_HISTORY_GACHA_TAG_GRADIENT =
    'linear-gradient(90deg, rgba(255, 233, 110, 0.7) 0%, rgba(255, 104, 99, 0.7) 33.333%, rgba(103, 96, 255, 0.7) 66.667%, rgba(48, 79, 255, 0.7) 100%)';

/** Behind a slab image while it loads or when there is none. */
export const CARDS_IMAGE_PLACEHOLDER_CLASS_NAME = 'bg-[#14171A] bg-gradient-to-b from-[#2A2E33] to-[#0F1114]';
