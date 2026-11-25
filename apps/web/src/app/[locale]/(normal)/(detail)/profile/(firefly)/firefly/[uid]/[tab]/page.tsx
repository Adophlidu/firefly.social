import { redirect, RedirectType } from 'next/navigation.js';

import { FireflyAssets } from '#/components/FireflyProfile/FireflyAssets.js';
import { FireflyTakes } from '#/components/FireflyProfile/FireflyTakes.js';
import { FireflyTrades } from '#/components/FireflyProfile/FireflyTrades.js';
import {
    FireflyAssetsFilter,
    FireflyProfileTab,
    FireflyTradesFilter,
    isFireflyProfileTab,
} from '#/constants/fireflyProfile.js';
import { appendSearchParams, type PageSearchParams } from '#/helpers/appendSearchParams.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';
import { resolveFireflyProfileRoute } from '#/helpers/resolveFireflyProfileRoute.js';

interface Props {
    params: Promise<{ uid: string; tab: string }>;
    searchParams: Promise<PageSearchParams>;
}

export default async function Page(props: Props) {
    const { uid, tab } = await props.params;

    // The bare tab URL is the default sub-tab; the others live at `/:tab/:filter`.
    switch (tab) {
        case FireflyProfileTab.Assets:
            return <FireflyAssets filter={FireflyAssetsFilter.Crypto} />;
        case FireflyProfileTab.Trades:
            return <FireflyTrades filter={FireflyTradesFilter.Tokens} />;
        case FireflyProfileTab.Takes:
            // Absent while the comments switch is off (see FIREFLY_PROFILE_TABS); it then falls back below.
            if (isFireflyProfileTab(tab)) return <FireflyTakes />;
            break;
    }

    // Portfolio lives at the bare URL; a miscased or unknown tab falls back instead of 404ing.
    const route = resolveFireflyProfileRoute(tab);
    redirect(
        appendSearchParams(getFireflyProfileUrl(uid, route.tab, route.filter), await props.searchParams),
        RedirectType.replace,
    );
}
