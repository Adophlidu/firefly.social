import { useEffect } from 'react';

import { openPredictionPage } from '#/helpers/openPredictionPage.js';
import { consumePendingPrediction } from '#/helpers/pendingPrediction.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';

/** Reopens the order form of a Buy clicked while signed out, once the visitor is back on that page. */
export function useResumePendingPrediction(pathname: string) {
    const isLogin = useIsLoginFirefly();

    useEffect(() => {
        if (!isLogin) return;
        const pending = consumePendingPrediction(pathname);
        if (pending) void openPredictionPage(pending.slug, pending.options);
    }, [isLogin, pathname]);
}
