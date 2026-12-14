import { memo, useEffect } from 'react';

import { CardsCollectionList } from '#/components/Cards/CardsCollectionList.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';

/** Cells the home tab shows at first, and how many more each `Show more` reveals. */
const PREVIEW_COUNT = 5;

/** The wallets-home Cards tab (FW-8222): the owned cards with their buyback offers, 5 at a time. */
export const CardsTab = memo(function CardsTab() {
    useEffect(() => {
        captureWalletTelemetryEvent(WalletTelemetryEventId.CARDS_TAB_OPEN_SUCCESS, {});
    }, []);

    return <CardsCollectionList limit={PREVIEW_COUNT} pageStep={PREVIEW_COUNT} />;
});
