import type { LayoutProps, SearchProps } from '@dimensiondev/types';
import { isValidTxId } from '@dimensiondev/utils/isValidTxId';
import { notFound } from 'next/navigation.js';

import { TipsDetailWithView } from '#/app/[locale]/(normal)/(detail)/tx/[chain_id]/[hash]/TipsDetailWithView.js';
import { SwapDetail } from '#/components/Swap/SwapDetail.js';
import { isIntentSwapDetail } from '#/helpers/isIntentSwapDetail.js';
import { resolveTxPageUrl } from '#/helpers/resolveTxPageUrl.js';
import { getTransactionPageData } from '#/providers/firefly/metadata/getTransactionPageData.js';
import { getTransactionPageMetadata } from '#/providers/firefly/metadata/getTransactionPageMetadata.js';

type Props = LayoutProps<{ chain_id: string; hash: string }> & SearchProps<{ intent?: string; is_intent?: string }>;

export async function generateMetadata(props: Props) {
    const [{ chain_id, hash }, { intent, is_intent: isIntentParam }] = await Promise.all([
        props.params,
        props.searchParams,
    ]);
    const chainId = Number.parseInt(chain_id, 10);
    const pathname = resolveTxPageUrl(hash, chainId, undefined, isIntentSwapDetail(intent, isIntentParam));
    return getTransactionPageMetadata(chainId, hash, pathname);
}

export default async function Page(props: Props) {
    const [{ chain_id, hash }, { intent, is_intent: isIntentParam }] = await Promise.all([
        props.params,
        props.searchParams,
    ]);
    const chainId = Number(chain_id);
    const isIntent = isIntentSwapDetail(intent, isIntentParam);

    if (!isIntent && !isValidTxId(hash)) notFound();

    if (!isIntent) {
        const pageData = await getTransactionPageData(chainId, hash);
        if (pageData?.kind === 'tips') return <TipsDetailWithView tipsData={pageData.data} />;
    }

    return <SwapDetail chainId={chainId} hash={hash} />;
}
