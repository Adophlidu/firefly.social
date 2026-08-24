import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';

import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

/** Clicked a price point on the token detail kline chart. */
export function captureTokenDetailKlineClickEvent() {
    return runInSafeAsync(() => {
        return TelemetryProvider.captureEvent(EventId.TOKEN_DETAIL_KLINE_CLICK, {});
    });
}

/** Clicked Swap on the token detail page. */
export function captureTokenDetailSwapClickEvent() {
    return runInSafeAsync(() => {
        return TelemetryProvider.captureEvent(EventId.TOKEN_DETAIL_SWAP_CLICK, {});
    });
}

/** Clicked the Holders tab (or one of its sub-tabs) on the token detail page. */
export function captureTokenDetailHoldersClickEvent() {
    return runInSafeAsync(() => {
        return TelemetryProvider.captureEvent(EventId.TOKEN_DETAIL_HOLDERS_CLICK, {});
    });
}

/** Clicked the Transactions tab on the token detail page. */
export function captureTokenDetailTransactionsClickEvent() {
    return runInSafeAsync(() => {
        return TelemetryProvider.captureEvent(EventId.TOKEN_DETAIL_TRANSACTIONS_CLICK, {});
    });
}

/** Clicked a profile link anywhere on the token detail page. */
export function captureTokenDetailProfileClickEvent() {
    return runInSafeAsync(() => {
        return TelemetryProvider.captureEvent(EventId.TOKEN_DETAIL_PROFILE_CLICK, {});
    });
}

/** Clicked the Posts tab on the token detail page. */
export function captureTokenDetailPostsClickEvent() {
    return runInSafeAsync(() => {
        return TelemetryProvider.captureEvent(EventId.TOKEN_DETAIL_POSTS_CLICK, {});
    });
}
