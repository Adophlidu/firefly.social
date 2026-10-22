import type { CnFunction } from 'cn';
import type { ClassGroupDef, DefaultClassGroupIds } from 'cn/config';
import { createCn, validators } from 'cn/config';

const { isNumber, isArbitraryValue, isArbitraryLength, isArbitraryVariableLength, isTshirtSize } = validators;

/**
 * The `*-opacity-*` helpers only exist in Tailwind v3, where they merely set the
 * `--tw-*-opacity` custom property that the matching colour utility consumes.
 * The v4 defaults mis-file them into that colour group, so
 * `bg-danger bg-opacity-20` collapses to `bg-opacity-20` and the background
 * colour disappears. They need groups of their own.
 *
 * They deliberately do NOT conflict with the colour groups: Tailwind v3 emits the
 * `backgroundOpacity` / `textOpacity` / `borderOpacity` … plugins *after* the
 * colour plugins, so `.bg-opacity-20` wins the `--tw-bg-opacity` cascade no
 * matter which class the caller wrote last. Keeping both classes in both orders
 * is what the stylesheet already does.
 */
const OPACITY_HELPER_IDS = [
    'bg-opacity',
    'text-opacity',
    'border-opacity',
    'ring-opacity',
    'divide-opacity',
    'placeholder-opacity',
] as const;

type OpacityHelperId = (typeof OPACITY_HELPER_IDS)[number];

/** A whole class-group definition list. */
type ClassGroup = readonly ClassGroupDef[];

/**
 * `theme.extend.boxShadow`, the union of every app's `tailwind.config.cjs`.
 * Unregistered, `shadow-popover` is read as a shadow *colour*, never merges with
 * `shadow-lg`, and both `box-shadow` declarations survive.
 */
const BOX_SHADOW = [
    'send',
    'popover',
    'messageShadow',
    'accountCardShadowLight',
    'accountCardShadowDark',
    'lightS3',
    'inputDanger',
    'primary',
    'primaryDark',
    'lensCard',
    'farcasterCard',
    'bskyCard',
    'xCard',
    'lightHighlightCard',
    'dangerCard',
    'popup3',
];

/**
 * `theme.extend.zIndex`. `z-1` already matches the default integer validator, so
 * only the named layers have to be added — without them `z-navbar z-modal`
 * leaves two `z-index` declarations behind.
 */
const Z_INDEX = ['navbar', 'banner', 'menu', 'modal', 'dropdown', 'toast', 'overlay'];

/**
 * `theme.extend.backgroundImage` plus Tailwind v3's `bg-gradient-to-*`, which v4
 * renamed to `bg-linear-to-*`. The v4 defaults file both under `bg-color`, so
 * `bg-main` deletes the entire gradient.
 */
const BG_IMAGE = ['gradient-radial', 'gradient-conic', { 'gradient-to': ['t', 'tr', 'r', 'br', 'b', 'bl', 'l', 'tl'] }];

/**
 * `tailwindcss-safe-area` emits `<util>-safe` and, for every spacing value,
 * `<util>-safe-offset-<n>` / `<util>-safe-or-<n>`. All of them are unknown to
 * the merge engine, so `pb-safe pb-4` does not merge.
 */
const SAFE_AREA_SUFFIXES: ClassGroup = ['safe', { safe: [{ offset: [isNumber] }, { or: [isNumber] }] }];

/** Every class-group id whose utility the safe-area plugin extends with a `-safe` value. */
const SAFE_AREA_GROUPS = [
    'p',
    'px',
    'py',
    'ps',
    'pe',
    'pt',
    'pr',
    'pb',
    'pl',
    'm',
    'mx',
    'my',
    'ms',
    'me',
    'mt',
    'mr',
    'mb',
    'ml',
    'scroll-p',
    'scroll-px',
    'scroll-py',
    'scroll-ps',
    'scroll-pe',
    'scroll-pt',
    'scroll-pr',
    'scroll-pb',
    'scroll-pl',
    'scroll-m',
    'scroll-mx',
    'scroll-my',
    'scroll-ms',
    'scroll-me',
    'scroll-mt',
    'scroll-mr',
    'scroll-mb',
    'scroll-ml',
    'inset',
    'inset-x',
    'inset-y',
    'start',
    'end',
    'top',
    'right',
    'bottom',
    'left',
] as const satisfies readonly DefaultClassGroupIds[];

const safeAreaClassGroups: Partial<Record<(typeof SAFE_AREA_GROUPS)[number], ClassGroup>> = {};
for (const id of SAFE_AREA_GROUPS) safeAreaClassGroups[id] = [{ [id]: SAFE_AREA_SUFFIXES }];

const opacityHelperClassGroups: Partial<Record<OpacityHelperId, ClassGroup>> = {};
for (const id of OPACITY_HELPER_IDS) opacityHelperClassGroups[id] = [{ [id]: [isNumber, isArbitraryValue] }];

/**
 * `cn` configured for this repository, published as `@dimensiondev/utils/cn`.
 *
 * The engine is shadcn-ui's `cn` (the successor of `cnfast`, output-equivalent to
 * clsx + tailwind-merge). Its defaults are written for Tailwind CSS **v4** while
 * the repo runs Tailwind CSS 3.4, so two independent classes of
 * misclassification have to be repaired:
 *
 * 1. the repo's own `theme.extend` values (fontSize `micro` / `caption` /
 *    `small` / `medium`, fontWeight `inherit`, fontFamily, zIndex names,
 *    backgroundImage, boxShadow names, animation) and its plugin utilities
 *    (`tailwindcss-safe-area`, `tailwindcss-animate`), which the defaults
 *    simply do not know;
 * 2. Tailwind v3 utilities that v4 removed or renamed — `*-opacity-*`,
 *    `bg-gradient-to-*`, a bare `outline`, `flex-grow` / `flex-shrink`,
 *    `overflow-ellipsis`, `max-w-screen-*`, `decoration-slice|clone`,
 *    `placeholder-<color>` — which the defaults either ignore or, worse, file
 *    into a permissive colour group and then silently drop.
 */
const mergeClasses: CnFunction = createCn({
    // The default is already 500; spell it out because the merge cache's whole
    // cost model in list rendering depends on this cache being hit.
    cacheSize: 500,
    override: {
        classGroups: {
            // Tailwind v3's bare `outline` is `outline-style: solid`, v4's is
            // `outline-width: 1px`. Left in `outline-w`, `outline outline-[0.5px]`
            // drops the style and the outline stops painting. Remove the bare
            // token here and re-register it under `outline-style` below.
            'outline-w': [{ outline: [isNumber, isArbitraryVariableLength, isArbitraryLength] }],
        },
    },
    extend: {
        theme: {
            // theme.extend.fontSize — otherwise `text-medium` is read as a text
            // *colour* and `text-main` silently deletes the font size.
            text: ['micro', 'caption', 'small', 'medium'],
            // theme.extend.fontWeight.inherit — otherwise `font-inherit` is read
            // as a font *family* and collides with `font-inter`.
            'font-weight': ['inherit'],
            // theme.extend.fontFamily
            font: ['inter', 'bedstead'],
            // theme.extend.boxShadow
            shadow: BOX_SHADOW,
            // theme.extend.animation
            animate: ['price-flash'],
        },
        classGroups: {
            z: [{ z: Z_INDEX }],
            'bg-image': [{ bg: BG_IMAGE }],
            ...safeAreaClassGroups,
            // The safe-area plugin's viewport-height utilities.
            h: [{ h: ['screen-safe'] }],
            'min-h': [{ 'min-h': ['screen-safe'] }],
            'max-h': [{ 'max-h': ['screen-safe'] }],
            ...opacityHelperClassGroups,
            // v3 spellings of grow / shrink.
            grow: ['flex-grow', { 'flex-grow': [isNumber] }],
            shrink: ['flex-shrink', { 'flex-shrink': [isNumber] }],
            // v3 spelling of text-ellipsis.
            'text-overflow': ['overflow-ellipsis'],
            // v3 `max-w-screen-<breakpoint>`.
            'max-w': [{ 'max-w': [{ screen: [isTshirtSize] }] }],
            // v3 box-decoration-break; without this `decoration-clone` is read as
            // a text-decoration colour and dies next to `decoration-main`.
            'box-decoration': ['decoration-slice', 'decoration-clone'],
            // v3 placeholder colours (`placeholder-main`); v4 replaced them with
            // the `placeholder:` variant, so the default group matches nothing.
            'placeholder-color': [{ placeholder: [() => true] }],
            'outline-style': ['outline'],
            // tailwindcss-animate, used by apps/wallet.
            animate: ['animate-in', 'animate-out'],
        },
    },
});

/**
 * Narrower than the engine's `ClassValue`: arrays, numbers and bare booleans are
 * rejected, so a condition goes in the object form (`{ active: isActive }`).
 */
export function cn(...classes: Array<string | null | undefined | Record<string, boolean>>): string {
    return mergeClasses(...classes);
}
