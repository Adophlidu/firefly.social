'use client';

import { ScrollListKey, Source } from '@dimensiondev/enums';
import { Trans } from '@lingui/react/macro';
import { uniqBy } from 'lodash-es';
import { useCallback } from 'react';

import {
    type PredictionSearchItem,
    type SearchPredictionContentPagedData,
    useSearchPredictionContent,
} from '#/app/[locale]/(normal)/(search)/search/[...slug]/pages/useSearchPredictionContent.js';
import { BetItem } from '#/components/BetItem.js';
import { ListInPage } from '#/components/ListInPage.js';
import { PredictionPolymarketListItem } from '#/components/Prediction/PredictionPolymarketListItem.js';
import { SearchPredictionEventStatusTabs } from '#/components/Search/SearchPredictionEventStatusTabs.js';
import { collapsePeriodicCryptoEvents } from '#/helpers/prediction/category/collapsePeriodicCryptoEvents.js';
import { usePolymarketListSportsPrices } from '#/hooks/prediction/usePolymarketListSportsPrices.js';
import { capturePolymarketSearchEventClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import type { PolymarketEventListData } from '#/providers/types/Firefly.js';
import { useSearchPredictionEventStatus } from '#/store/useSearchPredictionFilterStore.js';
import { useSearchStateStore } from '#/store/useSearchStore.js';
import type { BetsEventDataForUI } from '#/types/prediction.js';

// Raw PolymarketEventListData has no `platform`; formatted BetsEventDataForUI does.
const isBetsEventDataForUI = (x: PredictionSearchItem): x is BetsEventDataForUI => 'platform' in x;

function selector(data: SearchPredictionContentPagedData) {
    const events = uniqBy(
        data.pages.flatMap((x) => x?.data?.events || []),
        (e) => e.id,
    );
    // The pinned prediction (URL search) is a formatted BetsEventDataForUI at the front; only the
    // raw Polymarket results can hold duplicate Up/Down windows, so collapse those (FW-8060).
    const pinned = events.filter(isBetsEventDataForUI);
    const raw = events.filter((x): x is PolymarketEventListData => !isBetsEventDataForUI(x));
    return [...pinned, ...collapsePeriodicCryptoEvents(raw)];
}

export function SearchPredictionContent() {
    const { searchKeyword, source } = useSearchStateStore();
    const [eventStatus] = useSearchPredictionEventStatus();
    const queryResult = useSearchPredictionContent(searchKeyword, source, eventStatus, selector);

    const items = queryResult.data;
    const liveMarketPrices = usePolymarketListSportsPrices(
        items.filter((x): x is PolymarketEventListData => !isBetsEventDataForUI(x)),
    );

    const itemContent = useCallback(
        (_: number, data: PredictionSearchItem) => {
            if (isBetsEventDataForUI(data)) {
                // Pinned prediction detail (search keyword was a prediction URL).
                return (
                    <BetItem
                        key={data.id}
                        event={data}
                        openLinkInNewTab={false}
                        platform={data.platform}
                        className="mb-4"
                        onLinkClick={() => {
                            capturePolymarketSearchEventClick(data.slug ?? '', data.title);
                        }}
                    />
                );
            }
            // Raw search result — render through the same component the trending page uses.
            return (
                <div className="pb-3">
                    <PredictionPolymarketListItem
                        key={data.id}
                        data={data}
                        liveMarketPrices={liveMarketPrices}
                        sportsCellClassName="hover:!bg-bg"
                        onLinkClick={() => capturePolymarketSearchEventClick(data.slug ?? '', data.title)}
                    />
                </div>
            );
        },
        [liveMarketPrices],
    );

    return (
        <>
            <SearchPredictionEventStatusTabs className="lg:hidden" />
            <div className="p-4">
                <ListInPage
                    queryResult={queryResult}
                    source={Source.Prediction}
                    VirtualListProps={{
                        listKey: `${ScrollListKey.Prediction}:explore:${source}`,
                        computeItemKey: (index, item) => `${item.id}-${index}`,
                        itemContent,
                    }}
                    NoResultsFallbackProps={{
                        message: <Trans>No predictions found</Trans>,
                    }}
                />
            </div>
        </>
    );
}
