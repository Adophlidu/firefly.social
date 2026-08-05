'use client';

import BookmarkActiveIcon from '@dimensiondev/assets/bookmark.selected.svg';
import BookmarkIcon from '@dimensiondev/assets/bookmark.svg';
import { classNames } from '@dimensiondev/utils';
import { t } from '@lingui/core/macro';
import { memo, useMemo } from 'react';

import { Link } from '@/components/Link.js';
import { PredictionCategoryHorizontalScroll } from '@/components/Prediction/Category/PredictionCategoryHorizontalScroll.js';
import { PredictionCategoryVerticalDivider } from '@/components/Prediction/Category/PredictionCategoryVerticalDivider.js';
import { buildPredictionCategoryHrefForPrimary } from '@/helpers/prediction/category/buildPredictionCategoryHref.js';
import { PREDICTION_CATEGORY_SCROLL_KEY_ATTR } from '@/helpers/prediction/category/getCategoryScrollKey.js';
import { partitionPrimaryCategorySlugs } from '@/helpers/prediction/category/partitionCategorySlugs.js';
import type { CategorySlugContext } from '@/helpers/prediction/category/resolveCategorySlugContext.js';
import { resolvePredictionCategoryLabel } from '@/helpers/prediction/category/resolvePredictionCategoryLabel.js';
import { useIsLoginFirefly } from '@/hooks/useIsLoginFirefly.js';
import { useLocale } from '@/hooks/useLocale.js';
import { capturePolymarketHomeCategoryClick } from '@/providers/telemetry/capturePolymarketEvent.js';
import type { PolymarketEventSlugListData } from '@/providers/types/Firefly.js';

const BOOKMARK_SLUG = 'bookmark';

interface Props {
    slugs: PolymarketEventSlugListData[];
    context: CategorySlugContext;
}

function PrimaryTab({ item, isActive }: { item: PolymarketEventSlugListData; isActive: boolean }) {
    const locale = useLocale();
    return (
        <Link
            replace
            href={buildPredictionCategoryHrefForPrimary(item)}
            onClick={() => capturePolymarketHomeCategoryClick(item.slug, item.label, 1)}
            {...{ [PREDICTION_CATEGORY_SCROLL_KEY_ATTR]: item.slug }}
            className={classNames(
                'flex h-12 shrink-0 items-center border-b-4 text-base font-bold transition-colors',
                isActive ? 'border-highlight text-highlight' : 'border-transparent text-third hover:text-main',
            )}
        >
            {resolvePredictionCategoryLabel(locale, item.label)}
        </Link>
    );
}

export const PredictionCategoryPrimaryTabs = memo<Props>(function PredictionCategoryPrimaryTabs({ slugs, context }) {
    const { leading, main } = useMemo(() => partitionPrimaryCategorySlugs(slugs), [slugs]);
    const showDivider = leading.length > 0 && main.length > 0;
    const isLogin = useIsLoginFirefly();
    const isBookmarkActive = context.primaryItem.slug === BOOKMARK_SLUG;

    return (
        <PredictionCategoryHorizontalScroll
            scrollActiveKey={context.primaryItem.slug}
            className="no-scrollbar flex w-full items-center gap-5 overflow-x-auto border-b border-line px-4"
        >
            {isLogin ? (
                <Link
                    replace
                    href={buildPredictionCategoryHrefForPrimary({ slug: BOOKMARK_SLUG } as PolymarketEventSlugListData)}
                    aria-label={t`Bookmarks`}
                    {...{ [PREDICTION_CATEGORY_SCROLL_KEY_ATTR]: BOOKMARK_SLUG }}
                    className={classNames(
                        'flex h-12 shrink-0 items-center transition-colors',
                        isBookmarkActive ? 'text-warn' : 'text-third hover:text-main',
                    )}
                >
                    {isBookmarkActive ? (
                        <BookmarkActiveIcon width={20} height={20} className="-translate-y-0.5" />
                    ) : (
                        <BookmarkIcon width={20} height={20} className="-translate-y-0.5" />
                    )}
                </Link>
            ) : null}
            {leading.map((item) => (
                <PrimaryTab key={item.slug} item={item} isActive={context.primaryItem.slug === item.slug} />
            ))}
            {showDivider ? <PredictionCategoryVerticalDivider /> : null}
            {main.map((item) => (
                <PrimaryTab key={item.slug} item={item} isActive={context.primaryItem.slug === item.slug} />
            ))}
        </PredictionCategoryHorizontalScroll>
    );
});
