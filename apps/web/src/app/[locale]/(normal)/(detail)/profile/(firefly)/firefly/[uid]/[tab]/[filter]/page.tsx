import type { LayoutProps } from '@dimensiondev/types';
import { notFound } from 'next/navigation.js';

import { FireflyAssets } from '#/components/FireflyProfile/FireflyAssets.js';
import { FireflyTrades } from '#/components/FireflyProfile/FireflyTrades.js';
import { FireflyProfileTab, isFireflyAssetsFilter, isFireflyTradesFilter } from '#/constants/fireflyProfile.js';

interface Props extends LayoutProps<{ uid: string; tab: string; filter: string }> {}

export default async function Page(props: Props) {
    const { tab, filter } = await props.params;
    if (tab === FireflyProfileTab.Assets && isFireflyAssetsFilter(filter)) return <FireflyAssets filter={filter} />;
    if (tab === FireflyProfileTab.Trades && isFireflyTradesFilter(filter)) return <FireflyTrades filter={filter} />;
    notFound();
}
