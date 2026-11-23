import { redirect, RedirectType } from 'next/navigation.js';

import { FireflyAssets } from '#/components/FireflyProfile/FireflyAssets.js';
import { FireflyTrades } from '#/components/FireflyProfile/FireflyTrades.js';
import { FireflyProfileTab, isFireflyAssetsFilter, isFireflyTradesFilter } from '#/constants/fireflyProfile.js';
import { appendSearchParams, type PageSearchParams } from '#/helpers/appendSearchParams.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';
import { resolveFireflyProfileRoute } from '#/helpers/resolveFireflyProfileRoute.js';

interface Props {
    params: Promise<{ uid: string; tab: string; filter: string }>;
    searchParams: Promise<PageSearchParams>;
}

export default async function Page(props: Props) {
    const { uid, tab, filter } = await props.params;
    if (tab === FireflyProfileTab.Assets && isFireflyAssetsFilter(filter)) return <FireflyAssets filter={filter} />;
    if (tab === FireflyProfileTab.Trades && isFireflyTradesFilter(filter)) return <FireflyTrades filter={filter} />;

    // A miscased or unknown segment falls back to the nearest valid tab instead of 404ing.
    const route = resolveFireflyProfileRoute(tab, filter);
    redirect(
        appendSearchParams(getFireflyProfileUrl(uid, route.tab, route.filter), await props.searchParams),
        RedirectType.replace,
    );
}
