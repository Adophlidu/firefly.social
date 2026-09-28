/**
 * Lives under `components/` rather than `constants/` because `tailwind.config.cjs` only
 * scans `components`, `hooks`, `modals` and `routes`: a class string parked anywhere else
 * is invisible to Tailwind and never reaches the stylesheet.
 *
 * The `tabsListVariants` / `tabsTriggerVariants` rows that survived the deletion of
 * `components/ui/tabs.tsx`: cva's base string followed by the `second`, `bold` and
 * `wallet` variants, in that order. Call sites keep passing them through `classNames()` together with
 * their own overrides, so tailwind-merge sees the same single string it saw when cva
 * composed it — including the internal conflicts, such as the list base's
 * `justify-center` losing to `second`'s `justify-start`.
 */
export const SECOND_TAB_LIST_CLASS_NAME =
    'inline-flex items-center justify-center space-x-0 border-b border-b-secondaryLine justify-start h-11 gap-4';

export const SECOND_TAB_ITEM_CLASS_NAME =
    'inline-flex items-center justify-center whitespace-nowrap transition-all focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 h-11 leading-11 border-b-2 text-center text-base font-semibold hover:cursor-pointer hover:text-main px-1 data-[state=active]:border-current data-[state=active]:text-main data-[state=inactive]:border-transparent data-[state=inactive]:text-third';

export const BOLD_TAB_LIST_CLASS_NAME = 'inline-flex items-center justify-center space-x-3';

export const BOLD_TAB_ITEM_CLASS_NAME =
    'inline-flex items-center justify-center whitespace-nowrap transition-all focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 text-lg font-bold leading-6 text-third data-[state=active]:text-main';

export const WALLET_TAB_LIST_CLASS_NAME = 'inline-flex items-center justify-center space-x-0 justify-start h-12 gap-4';

export const WALLET_TAB_ITEM_CLASS_NAME =
    'inline-flex items-center justify-center whitespace-nowrap transition-all focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 h-12 cursor-pointer border-b-[3px] border-transparent px-0 text-center text-base font-medium text-third duration-100 hover:text-main data-[state=active]:border-[#EC4E9D] data-[state=active]:font-bold data-[state=active]:text-main';
