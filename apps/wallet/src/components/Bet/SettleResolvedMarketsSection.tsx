import betImageFallback from '@dimensiondev/assets/bet-image-fallback.svg?url';
import { Trans } from '@lingui/react/macro';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { lazy, Suspense, useState } from 'react';
import type { Address } from 'viem';

import { DialogOrDrawer, DialogOrDrawerTrigger } from '#/components/DialogOrDrawer.js';
import { Image } from '#/components/Image.js';
import { formatPnlUSD } from '#/helpers/formatPnlUSD.js';
import { useLocale } from '#/helpers/getCookies.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getPolymarketClaimableProceedsQueryOptions } from '#/queries/firefly/getPolymarketClaimableProceedsQueryOptions.js';

const SettleResolvedMarketsModal = lazy(() =>
    import('#/components/Bet/SettleResolvedMarketsModal.js').then((m) => ({ default: m.SettleResolvedMarketsModal })),
);

export function SettleResolvedMarketsSection({ proxyAddress }: { proxyAddress: Address }) {
    const [open, setOpen] = useState(false);

    const locale = useLocale();
    const { data } = useSuspenseQuery(getPolymarketClaimableProceedsQueryOptions(proxyAddress, locale));
    const { items: winningItems, totalWon: totalWinAmount } = data;
    const { data: account } = useQuery(getPolymarketAccountQueryOptions());

    // Only render if there are winning positions to claim; auto-redeem settles them without a manual Claim All.
    if (winningItems.length === 0 || account?.auto_redeem_enabled === true) return null;

    // Get up to 3 avatars from winning positions
    const previewItems = winningItems.slice(0, 3);
    const totalWonText = formatPnlUSD(totalWinAmount);

    return (
        <DialogOrDrawer open={open} onOpenChange={setOpen}>
            <DialogOrDrawerTrigger asChild>
                <button
                    type="button"
                    className="ui-v2 box-border flex w-full items-center justify-between gap-4 rounded-2xl bg-ui-v2-surface-base p-4 text-left"
                    onClick={() =>
                        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_CLAIM_PROCEEDS_OPEN_SUCCESS, {
                            proxy_wallet_address: proxyAddress,
                        })
                    }
                >
                    <span className="flex min-w-0 items-center gap-2">
                        <span className="flex shrink-0 items-center">
                            {previewItems.map((x, idx) => (
                                <span
                                    key={`${x.conditionId}-${idx}`}
                                    className="mr-[-16px] size-10 overflow-hidden rounded-[10px] border border-ui-v2-border-subtle bg-ui-v2-surface-elevated last:mr-0"
                                >
                                    <Image
                                        src={x.image}
                                        alt=""
                                        width={40}
                                        height={40}
                                        fallback={betImageFallback}
                                        className="size-full object-cover"
                                    />
                                </span>
                            ))}
                        </span>
                        <span className="flex flex-col items-start justify-center">
                            <span className="text-medium font-semibold leading-[22px] text-ui-v2-text-primary">
                                {totalWonText}
                            </span>
                            <span className="text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                                <Trans>Claim proceeds</Trans>
                            </span>
                        </span>
                    </span>
                    <span className="flex h-9 shrink-0 items-center rounded-full bg-ui-v2-action-neutral px-3 text-small font-medium leading-4 text-ui-v2-text-on-primary">
                        <Trans>Claim</Trans>
                    </span>
                </button>
            </DialogOrDrawerTrigger>

            <Suspense fallback={null}>
                <SettleResolvedMarketsModal
                    onOpenChange={setOpen}
                    proxyAddress={proxyAddress}
                    winningItems={winningItems}
                    totalWinAmount={totalWinAmount}
                />
            </Suspense>
        </DialogOrDrawer>
    );
}
