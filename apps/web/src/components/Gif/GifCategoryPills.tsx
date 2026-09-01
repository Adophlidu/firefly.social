import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import {
    ArrowTrendingUpIcon,
    ClockIcon,
    FaceFrownIcon,
    FaceSmileIcon,
    HandThumbUpIcon,
    HeartIcon,
    SparklesIcon,
} from '@heroicons/react/24/outline';
import { t } from '@lingui/core/macro';
import { memo } from 'react';

export enum GifCategory {
    Recents = 'recents',
    Trending = 'trending',
    Love = 'love',
    Happy = 'happy',
    Sad = 'sad',
    Party = 'party',
    Yes = 'yes',
}

/**
 * Search terms match the official Bluesky app so both apps surface the same
 * results for the same pill. A null term means the featured/trending list.
 *
 * Labels carry a translation context because words this short collide with
 * unrelated entries in the catalog — a bare "Recent" is already translated as
 * "recent activity" and a bare "Yes" as the answer to a question.
 *
 * Each category also has an icon: seven text pills overflow the bar below the
 * md breakpoint, so narrow viewports show the icon instead.
 */
export function getGifCategories() {
    return [
        {
            id: GifCategory.Recents,
            icon: ClockIcon,
            label: t({ message: 'Recent', context: 'GIF category' }),
            searchTerm: null,
        },
        {
            id: GifCategory.Trending,
            icon: ArrowTrendingUpIcon,
            label: t({ message: 'Trending', context: 'GIF category' }),
            searchTerm: null,
        },
        {
            id: GifCategory.Love,
            icon: HeartIcon,
            label: t({ message: 'Love', context: 'GIF category' }),
            searchTerm: 'love',
        },
        {
            id: GifCategory.Happy,
            icon: FaceSmileIcon,
            label: t({ message: 'Happy', context: 'GIF category' }),
            searchTerm: 'happy',
        },
        {
            id: GifCategory.Sad,
            icon: FaceFrownIcon,
            label: t({ message: 'Sad', context: 'GIF category' }),
            searchTerm: 'cry',
        },
        {
            id: GifCategory.Party,
            icon: SparklesIcon,
            label: t({ message: 'Party', context: 'GIF category' }),
            searchTerm: 'congratulations',
        },
        {
            id: GifCategory.Yes,
            icon: HandThumbUpIcon,
            label: t({ message: 'Yes', context: 'GIF category' }),
            searchTerm: 'yes',
        },
    ];
}

export function resolveGifCategorySearchTerm(category: GifCategory) {
    return getGifCategories().find((x) => x.id === category)?.searchTerm ?? '';
}

interface GifCategoryPillsProps {
    activeCategory: GifCategory;
    /** Pills read as unselected while a search is running, since the query wins over the pill. */
    isSearching: boolean;
    hasRecents: boolean;
    onSelect: (category: GifCategory) => void;
}

export const GifCategoryPills = memo<GifCategoryPillsProps>(function GifCategoryPills({
    activeCategory,
    isSearching,
    hasRecents,
    onSelect,
}) {
    const categories = getGifCategories().filter((x) => x.id !== GifCategory.Recents || hasRecents);

    return (
        <div className="no-scrollbar mx-3 my-2.5 overflow-x-auto whitespace-nowrap rounded-3xl bg-lightBg px-4 py-1">
            {categories.map((category) => {
                const isActive = !isSearching && activeCategory === category.id;
                const Icon = category.icon;

                return (
                    <ClickableButton
                        key={category.id}
                        // The label is display:none below md, so it cannot be the accessible name there.
                        aria-label={category.label}
                        aria-pressed={isActive}
                        onClick={() => onSelect(category.id)}
                        className={classNames(
                            'mx-1 inline-flex size-7 items-center justify-center rounded-full text-base font-bold leading-7',
                            'md:mx-0 md:w-auto md:px-4',
                            {
                                'bg-lightBottom text-black dark:text-white': isActive,
                                'text-second': !isActive,
                            },
                        )}
                    >
                        <Icon className="size-4 md:hidden" />
                        <span className="hidden md:inline">{category.label}</span>
                    </ClickableButton>
                );
            })}
        </div>
    );
});
