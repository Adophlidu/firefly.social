'use client';

import { BookmarkIcon } from '@dimensiondev/icons/BookmarkIcon';
import { PredictionCategoryVerticalDivider } from '@dimensiondev/ui/PredictionCategoryVerticalDivider';
import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { memo, useMemo } from 'react';

import { Link } from '#/components/Link.js';
import { FeedLinkPrefetchContext } from '#/contexts/FeedLinkPrefetchContext.js';
import { buildPredictionCategoryHrefForPrimary } from '#/helpers/prediction/category/buildPredictionCategoryHref.js';
import { partitionPrimaryCategorySlugs } from '#/helpers/prediction/category/partitionCategorySlugs.js';
import type { CategorySlugContext } from '#/helpers/prediction/category/resolveCategorySlugContext.js';
import { resolvePredictionCategoryLabel } from '#/helpers/prediction/category/resolvePredictionCategoryLabel.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useLocale } from '#/hooks/useLocale.js';
import { capturePolymarketHomeCategoryClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import type { PolymarketEventSlugListData } from '#/providers/types/Firefly.js';

const BOOKMARK_SLUG = 'bookmark';

interface Props {
    slugs: PolymarketEventSlugListData[];
    context: CategorySlugContext;
}

function PrimaryTab({ item, isActive }: { item: PolymarketEventSlugListData; isActive: boolean }) {
    const locale = useLocale();
    return (
        <UnderlineTab
            component={Link}
            replace
            active={isActive}
            href={buildPredictionCategoryHrefForPrimary(item)}
            onClick={() => capturePolymarketHomeCategoryClick(item.slug, item.label, 1)}
        >
            {resolvePredictionCategoryLabel(locale, item.label)}
        </UnderlineTab>
    );
}

export const PredictionCategoryPrimaryTabs = memo<Props>(function PredictionCategoryPrimaryTabs({ slugs, context }) {
    const { leading, main } = useMemo(() => partitionPrimaryCategorySlugs(slugs), [slugs]);
    const showDivider = leading.length > 0 && main.length > 0;
    const isLogin = useIsLoginFirefly();
    const isBookmarkActive = context.primaryItem.slug === BOOKMARK_SLUG;

    return (
        // Prefetch on intent only: every tab otherwise prefetches on view, and categories outside
        // generateStaticParams render on demand on the server.
        <FeedLinkPrefetchContext.Provider value>
            <UnderlineTabs size="md" sticky={false}>
                {isLogin ? (
                    <Link
                        replace
                        href={buildPredictionCategoryHrefForPrimary({
                            slug: BOOKMARK_SLUG,
                        } as PolymarketEventSlugListData)}
                        aria-label={t`Bookmarks`}
                        aria-current={isBookmarkActive ? 'page' : undefined}
                        className={cn(
                            'flex h-12 shrink-0 items-center px-3 transition-colors',
                            isBookmarkActive ? 'text-warn' : 'text-third hover:text-main',
                        )}
                    >
                        {isBookmarkActive ? (
                            <BookmarkIcon variant="filled" width={20} height={20} className="-translate-y-0.5" />
                        ) : (
                            <BookmarkIcon width={20} height={20} className="-translate-y-0.5" />
                        )}
                    </Link>
                ) : null}
                {leading.map((item) => (
                    <PrimaryTab key={item.slug} item={item} isActive={context.primaryItem.slug === item.slug} />
                ))}
                {showDivider ? (
                    <span className="flex items-center">
                        <PredictionCategoryVerticalDivider />
                    </span>
                ) : null}
                {main.map((item) => (
                    <PrimaryTab key={item.slug} item={item} isActive={context.primaryItem.slug === item.slug} />
                ))}
            </UnderlineTabs>
        </FeedLinkPrefetchContext.Provider>
    );
});
