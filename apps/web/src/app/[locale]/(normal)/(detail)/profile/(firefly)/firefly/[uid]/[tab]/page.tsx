import type { LayoutProps } from '@dimensiondev/types';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { notFound, redirect, RedirectType } from 'next/navigation.js';

import { FireflyAssets } from '#/components/FireflyProfile/FireflyAssets.js';
import { FireflyTakes } from '#/components/FireflyProfile/FireflyTakes.js';
import { FireflyTrades } from '#/components/FireflyProfile/FireflyTrades.js';
import { FireflyProfileTab, isFireflyProfileTab } from '#/constants/fireflyProfile.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';

interface Props extends LayoutProps<{ uid: string; tab: string }> {}

export default async function Page(props: Props) {
    const { uid, tab } = await props.params;
    if (!isFireflyProfileTab(tab)) notFound();

    switch (tab) {
        case FireflyProfileTab.Portfolio:
            // Portfolio lives at the bare URL.
            return redirect(getFireflyProfileUrl(uid), RedirectType.replace);
        case FireflyProfileTab.Assets:
            return <FireflyAssets />;
        case FireflyProfileTab.Takes:
            return <FireflyTakes />;
        case FireflyProfileTab.Trades:
            return <FireflyTrades />;
        default:
            safeUnreachable(tab);
            notFound();
    }
}
