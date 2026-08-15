import type { LayoutProps } from '@dimensiondev/types';
import { isValidTxId } from '@dimensiondev/utils/isValidTxId';

import { TipsDetailWithView } from '#/app/[locale]/(normal)/tx/[chain_id]/[hash]/TipsDetailWithView.js';
import { SwapDetail } from '#/components/Swap/SwapDetail.js';
import { notFound } from '#/esm/navigation/server.js';
import { getTransactionPageData } from '#/providers/firefly/metadata/getTransactionPageData.js';
import { getTransactionPageMetadata } from '#/providers/firefly/metadata/getTransactionPageMetadata.js';

interface Props extends LayoutProps<{ chain_id: string; hash: string }> {}

export async function generateMetadata(props: Props) {
    const { chain_id, hash } = await props.params;
    const chainId = Number.parseInt(chain_id, 10);
    return getTransactionPageMetadata(chainId, hash, `/tx/${chainId}/${hash}`);
}

export default async function Page(props: Props) {
    const { chain_id, hash } = await props.params;
    const chainId = Number(chain_id);

    if (!isValidTxId(hash)) notFound();

    const pageData = await getTransactionPageData(chainId, hash);
    if (pageData?.kind === 'tips') return <TipsDetailWithView tipsData={pageData.data} />;

    return <SwapDetail chainId={chainId} hash={hash} />;
}
