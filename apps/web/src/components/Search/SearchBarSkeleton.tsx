import { cn } from '@dimensiondev/utils/cn';

export type SearchBarSlot = 'header' | 'secondary';

/**
 * Every height-relevant class of SearchBar lives here so the Suspense fallback in SearchBar.tsx
 * cannot drift away from the bar it stands in for. Both components import these constants.
 *
 * Field box: 1px border + 35px input (SEARCH_BAR_INPUT_CLASS_NAME) + 1px border = 37px.
 * header slot:    10px (py-2.5) + 37px + 10px (py-2.5) = 57px
 * secondary slot: 10px (pt-2.5) + 37px                 = 47px
 */
export const SEARCH_BAR_SLOT_CLASS_NAMES: Record<SearchBarSlot, string> = {
    header: 'hidden items-center px-4 py-2.5 md:flex',
    secondary: 'hidden items-center pt-2.5 md:flex',
};

/** Shape of the rounded field around the icon and the input; colors are added by each consumer. */
export const SEARCH_BAR_FIELD_CLASS_NAME = 'relative flex grow items-center rounded-xl border border-transparent px-3';

/** The input's box. `box-border` makes the 35px include its own padding, so the field is 37px tall. */
export const SEARCH_BAR_INPUT_CLASS_NAME = 'box-border h-[35px]';

interface SearchBarSkeletonProps {
    slot: SearchBarSlot;
}

export function SearchBarSkeleton({ slot }: SearchBarSkeletonProps) {
    return (
        <div className={SEARCH_BAR_SLOT_CLASS_NAMES[slot]} aria-hidden>
            <div className={cn(SEARCH_BAR_FIELD_CLASS_NAME, 'animate-pulse bg-skeleton motion-reduce:animate-none')}>
                {/* Empty spacer: it only has to give the field the same height as the real input. */}
                <div className={SEARCH_BAR_INPUT_CLASS_NAME} />
            </div>
        </div>
    );
}
