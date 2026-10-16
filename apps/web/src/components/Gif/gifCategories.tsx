import { FaceFrownIcon } from '@dimensiondev/icons/FaceFrownIcon';
import { FaceSmileIcon } from '@dimensiondev/icons/FaceSmileIcon';
import { FireflyAiIcon } from '@dimensiondev/icons/FireflyAiIcon';
import { HeartIcon } from '@dimensiondev/icons/HeartIcon';
import { ThumbUpIcon } from '@dimensiondev/icons/ThumbUpIcon';
import { TrendingUpIcon } from '@dimensiondev/icons/TrendingUpIcon';
import { Trans } from '@lingui/react/macro';
import type { ComponentType, SVGProps } from 'react';

export enum GifCategory {
    Trending = 'trending',
    Love = 'love',
    Happy = 'happy',
    Sad = 'sad',
    Party = 'party',
    Yes = 'yes',
}

export interface GifCategoryDefinition {
    id: GifCategory;
    icon: ComponentType<SVGProps<SVGSVGElement>>;
    /** A null term means the featured/trending listing rather than a search. */
    searchTerm: string | null;
}

/**
 * Search terms match the official Bluesky app so both apps surface the same
 * results for the same pill.
 *
 * Each category also has an icon: the text pills overflow the bar below the md
 * breakpoint, so narrow viewports show the icon instead. Recently picked GIFs
 * are not a pill any more — the picker lists them above the grid.
 */
export const GIF_CATEGORIES: GifCategoryDefinition[] = [
    { id: GifCategory.Trending, icon: TrendingUpIcon, searchTerm: null },
    { id: GifCategory.Love, icon: HeartIcon, searchTerm: 'love' },
    { id: GifCategory.Happy, icon: FaceSmileIcon, searchTerm: 'happy' },
    { id: GifCategory.Sad, icon: FaceFrownIcon, searchTerm: 'cry' },
    { id: GifCategory.Party, icon: FireflyAiIcon, searchTerm: 'congratulations' },
    { id: GifCategory.Yes, icon: ThumbUpIcon, searchTerm: 'yes' },
];

export function resolveGifCategorySearchTerm(category: GifCategory) {
    return GIF_CATEGORIES.find((x) => x.id === category)?.searchTerm ?? '';
}

/**
 * Labels carry a translation context because words this short collide with
 * unrelated entries in the catalog — a bare "Yes" is already translated as the
 * answer to a question.
 */
export function GifCategoryLabel({ id }: { id: GifCategory }) {
    switch (id) {
        case GifCategory.Trending:
            return <Trans context="GIF category">Trending</Trans>;
        case GifCategory.Love:
            return <Trans context="GIF category">Love</Trans>;
        case GifCategory.Happy:
            return <Trans context="GIF category">Happy</Trans>;
        case GifCategory.Sad:
            return <Trans context="GIF category">Sad</Trans>;
        case GifCategory.Party:
            return <Trans context="GIF category">Party</Trans>;
        case GifCategory.Yes:
            return <Trans context="GIF category">Yes</Trans>;
    }
}
