import type { Metadata } from 'next';

import { FireflyHotpotPage } from '#/components/FireflyHotpot/FireflyHotpotPage.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export const metadata: Metadata = createSiteMetadata('/firefly-hotpot-iframe', {
    title: 'Web3 Hotpot Giveaway - Haidilao Singapore × Firefly',
    description: '在新加坡区块链黄金周期间完成去中心化社交任务，抽取官方 SG$50 海底捞无门槛代金券！',
});

export default function Page() {
    return <FireflyHotpotPage />;
}
