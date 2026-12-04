'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { secondaryChipClassName } from '@dimensiondev/ui/PredictionCategorySecondaryChip';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { FilterPopover } from '#/components/FilterPopover.js';
import { Link } from '#/components/Link.js';
import { PredictionCategorySlugIcon } from '#/components/Prediction/Category/PredictionCategorySlugIcon.js';
import { buildPredictionCategoryHref } from '#/helpers/prediction/category/buildPredictionCategoryHref.js';
import { PREDICTION_CATEGORY_SCROLL_KEY_ATTR } from '#/helpers/prediction/category/getCategoryScrollKey.js';
import type { CategorySlugContext } from '#/helpers/prediction/category/resolveCategorySlugContext.js';
import { resolvePredictionCategoryLabel } from '#/helpers/prediction/category/resolvePredictionCategoryLabel.js';
import { useLocale } from '#/hooks/useLocale.js';
import { capturePolymarketHomeCategoryClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import type { PolymarketEventSlugListData } from '#/providers/types/Firefly.js';

interface Props {
    item: PolymarketEventSlugListData;
    context: CategorySlugContext;
}

export const PredictionCategoryTertiaryDropdown = memo<Props>(function PredictionCategoryTertiaryDropdown({
    item,
    context,
}) {
    const locale = useLocale();
    const tertiaryItems = item.sub_slug ?? [];
    const isSecondaryActive = context.secondaryItem?.slug === item.slug;
    const isOpenBySelection = context.depth === 3 && isSecondaryActive;

    return (
        <div className="relative shrink-0" {...{ [PREDICTION_CATEGORY_SCROLL_KEY_ATTR]: item.slug }}>
            <FilterPopover
                panelChrome={false}
                panelProps={{ portal: false, anchor: 'bottom start' }}
                buttonProps={({ open }) => ({
                    className: cn(
                        secondaryChipClassName(isSecondaryActive || open),
                        'rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight',
                    ),
                })}
                // eslint-disable-next-line react/no-unstable-nested-components -- render prop, not a component
                button={({ open }) => (
                    <>
                        <PredictionCategorySlugIcon item={item} />
                        <span className="whitespace-nowrap">{resolvePredictionCategoryLabel(locale, item.label)}</span>
                        <ChevronDownIcon
                            width={14}
                            height={14}
                            className={cn('shrink-0 transition-transform', open ? 'rotate-180' : '')}
                        />
                    </>
                )}
                panelClassName="z-30 mt-2 min-w-[200px] max-w-[min(320px,90vw)] rounded-2xl border border-line bg-lightBottom p-2 shadow-popover dark:border dark:border-line dark:bg-darkBottom dark:shadow-none"
            >
                <div className="flex flex-col gap-0.5">
                    {tertiaryItems.map((tertiary) => {
                        const isActive = isOpenBySelection && context.activeItem.slug === tertiary.slug;
                        return (
                            <Link
                                replace
                                key={tertiary.slug}
                                href={buildPredictionCategoryHref(tertiary, [context.primaryItem, item])}
                                onClick={() => capturePolymarketHomeCategoryClick(tertiary.slug, tertiary.label, 3)}
                                className={cn(
                                    'flex items-center gap-2 rounded-xl p-2 text-sm font-medium text-main transition-colors hover:bg-lightBg',
                                    isActive ? 'bg-bg' : '',
                                )}
                            >
                                <PredictionCategorySlugIcon item={tertiary} />
                                <span className="min-w-0 flex-1 truncate">
                                    {resolvePredictionCategoryLabel(locale, tertiary.label)}
                                </span>
                            </Link>
                        );
                    })}
                </div>
            </FilterPopover>
        </div>
    );
});
