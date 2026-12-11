import ClaimWinningsSuccessIcon from '@dimensiondev/assets/claim-winnings-success.svg';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { formatPercentRateMin } from '@dimensiondev/utils/formatPercentRate';
import { waitForEthereumTransaction } from '@dimensiondev/web3/actions/waitForEthereumTransaction';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import { useMemo, useState } from 'react';
import type { Address, Hash } from 'viem';
import { polygon } from 'viem/chains';
import { useConfig } from 'wagmi';

import { AutoRedeemDialog } from '#/components/Bet/AutoRedeemDialog.js';
import { PositionShareSheet } from '#/components/Bet/PositionShare.js';
import { Button } from '#/components/Button.js';
import {
    DialogOrDrawerClose,
    DialogOrDrawerContent,
    DialogOrDrawerHeader,
    DialogOrDrawerTitle,
} from '#/components/DialogOrDrawer.js';
import { Image } from '#/components/Image.js';
import { enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { formatPnlUSD } from '#/helpers/formatPnlUSD.js';
import { toPolymarketClaimItem } from '#/helpers/polymarketClaim.js';
import { getPositionsQueryKeys } from '#/helpers/polymarketPositionsCache.js';
import { getWinningsShareImagePayload } from '#/helpers/polymarketShareImage.js';
import { usePolymarketShareIdentity } from '#/hooks/usePolymarketShareIdentity.js';
import { useSignMessageWithPrivy } from '#/hooks/useSignMessageWithPrivy.js';
import type { PolymarketClaimV2Item, PolymarketPosition } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getPolymarketWithdrawableAmountQueryOptions } from '#/queries/firefly/getPolymarketWithdrawableAmountQueryOptions.js';
import { getPolymarketUserValueQueryOptions } from '#/queries/polymarket/getPolymarketUserValueQueryOptions.js';
import { showEmbeddedWalletUIAtom } from '#/store/embeddedWallets.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';
import { store } from '#/store/index.js';

const POLYMARKET_CLAIM_ORIGINAL_MESSAGE = 'polymarket claim proceed';
const EMPTY_SETTLABLE_POSITIONS = {
    winningItems: [],
    losingItems: [],
    totalWinAmount: 0,
    allItems: [],
};

interface SettleResolvedMarketsModalProps {
    onOpenChange: (open: boolean) => void;
    proxyAddress: Address;
    winningItems: PolymarketPosition[];
    totalWinAmount: number;
}

export function SettleResolvedMarketsModal({
    onOpenChange,
    proxyAddress,
    winningItems,
    totalWinAmount,
}: SettleResolvedMarketsModalProps) {
    const config = useConfig();
    const queryClient = useQueryClient();
    const signMessage = useSignMessageWithPrivy();
    const [open, setOpen] = useState(false);
    const [autoRedeemOpen, setAutoRedeemOpen] = useState(false);
    // Absent field = backend has not shipped auto-redeem yet; the opt-in link stays hidden.
    const { data: polymarketAccount } = useQuery(getPolymarketAccountQueryOptions());
    const autoRedeemEnabled = polymarketAccount?.auto_redeem_enabled;

    // Build claim items for batch API (only winning items)
    const claimItems = useMemo(() => {
        return winningItems.map(toPolymarketClaimItem).filter((item): item is PolymarketClaimV2Item => Boolean(item));
    }, [winningItems]);

    const { mutate, isPending } = useMutation({
        mutationKey: ['polymarket-settle-resolved-markets', proxyAddress],
        async mutationFn() {
            store.set(showEmbeddedWalletUIAtom, false);
            const signature = await signMessage(POLYMARKET_CLAIM_ORIGINAL_MESSAGE);
            const data = await getFireflyEndpoint().polymarketBatchClaimV2({
                items: claimItems,
                original_message: POLYMARKET_CLAIM_ORIGINAL_MESSAGE,
                signature_message: signature,
            });
            await waitForEthereumTransaction(config, polygon.id, data.hash as Hash);
            return data;
        },
        async onSuccess() {
            enqueueSuccessMessage(<Trans>Claim requested</Trans>);
            onOpenChange(false);

            // Ask the host to play confetti full-screen; an in-iframe canvas would be clipped to the wallet box.
            if (sharePayload) {
                // Render the share image on the host (web) via the bridge, then open compose with it.
                iframeBridgeProvider
                    .request(IframeBridgeMethod.FIREFLY_WALLET_GENERATE_SHARE_IMAGE, { params: sharePayload.params })
                    .then(({ dataUrl }) =>
                        iframeBridgeProvider.request(IframeBridgeMethod.COMPOSE, {
                            text: sharePayload.link,
                            imageUrls: [dataUrl],
                        }),
                    )
                    .catch(() => {});
            }
            iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_CONFETTI, {}).catch(() => {});

            const proxy = proxyAddress.toLowerCase();
            const positionsQueryKeys = getPositionsQueryKeys(proxyAddress);
            // Optimistically hide section immediately by clearing cached data
            queryClient.setQueryData(['polymarket-settlable-positions', proxy], EMPTY_SETTLABLE_POSITIONS);
            queryClient.setQueryData(['polymarket-claimable-proceeds', proxy], []);

            // Force refresh immediately
            await Promise.all([
                queryClient.refetchQueries({ queryKey: positionsQueryKeys.current, exact: true, type: 'all' }),
                queryClient.refetchQueries({ queryKey: positionsQueryKeys.closed, exact: true, type: 'all' }),
                queryClient.refetchQueries({
                    queryKey: getPolymarketWithdrawableAmountQueryOptions(proxyAddress).queryKey,
                    exact: true,
                    type: 'all',
                }),
                queryClient.refetchQueries({
                    queryKey: getPolymarketUserValueQueryOptions(proxyAddress).queryKey,
                    exact: true,
                    type: 'all',
                }),
            ]);

            // Notify parent page to refetch
            iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
                type: 'position-operation',
                data: { action: 'settle-markets', address: proxyAddress },
            });
        },
        onError(error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            enqueueErrorMessage(<Trans>Failed to claim winnings</Trans>, { description: message });
        },
        onSettled() {
            store.set(showEmbeddedWalletUIAtom, true);
        },
    });

    const shareIdentity = usePolymarketShareIdentity(proxyAddress);
    const sharePayload = getWinningsShareImagePayload(winningItems, totalWinAmount, proxyAddress, shareIdentity);

    return (
        // `ui-v2` scopes the UI v2 tokens (surface, text, action colours) the sheet is drawn with.
        <DialogOrDrawerContent
            className="ui-v2 w-full gap-2 rounded-t-3xl bg-ui-v2-surface-base px-4 pb-6 text-ui-v2-text-primary sm:rounded-t-3xl"
            bodyClassName="gap-2 p-0"
        >
            <DialogOrDrawerHeader
                closeButton={false}
                className="shrink-0 !flex-row items-center justify-between gap-4 bg-ui-v2-surface-base px-0 py-4"
            >
                <DialogOrDrawerTitle className="flex grow justify-start text-base font-semibold leading-6 first:mr-0">
                    <Trans>Claim winnings</Trans>
                </DialogOrDrawerTitle>
                {/* The 20px glyph is the design's; the pseudo-element keeps a 44px tap target. */}
                <DialogOrDrawerClose asChild>
                    <button
                        type="button"
                        aria-label={t`Close`}
                        className="dark:hover:bg-darkBg relative flex size-6 shrink-0 items-center justify-center rounded text-ui-v2-text-primary outline-none transition after:absolute after:-inset-2.5 after:content-[''] hover:bg-lightBg focus-visible:ring-2 focus-visible:ring-main focus-visible:ring-offset-2"
                    >
                        <CloseIcon className="size-5" />
                    </button>
                </DialogOrDrawerClose>
            </DialogOrDrawerHeader>

            <div className="flex w-full flex-col gap-6 px-2">
                <div className="flex flex-col items-center gap-3">
                    <ClaimWinningsSuccessIcon width={64} height={64} />
                    <div className="flex flex-col items-center">
                        <div className="text-sm font-medium leading-5">
                            <Trans>You won</Trans>
                        </div>
                        <div className="font-mono text-[22px] font-semibold leading-[30px] text-ui-v2-text-success">
                            {formatPnlUSD(totalWinAmount)}
                        </div>
                        <div className="text-[13px] font-medium leading-4 text-ui-v2-text-tertiary">
                            <Trans>Great job predicting the future!</Trans>
                        </div>
                    </div>
                    {autoRedeemEnabled === false ? (
                        <button
                            type="button"
                            className="ui-v2 mx-auto flex h-8 shrink-0 items-center rounded-full bg-ui-v2-action-primary/[0.12] px-3 text-small font-medium leading-4 text-ui-v2-action-primary"
                            onClick={() => setAutoRedeemOpen(true)}
                        >
                            <Trans>Enable Auto Redeem</Trans>
                        </button>
                    ) : null}
                    {typeof autoRedeemEnabled === 'boolean' ? (
                        <AutoRedeemDialog
                            action="enable"
                            open={autoRedeemOpen}
                            onOpenChange={setAutoRedeemOpen}
                            onSuccess={(result) => {
                                if (result.catchUp === 'settled' || result.catchUp === 'empty') {
                                    onOpenChange(false);
                                }
                            }}
                        />
                    ) : null}
                </div>

                <div className="no-scrollbar flex max-h-[200px] min-h-0 w-full flex-col gap-4 overflow-y-auto">
                    {winningItems.map((x) => {
                        const betUsd = BigNumber(x.shares ?? 0).times(x.avg_price ?? 0);
                        const betText = formatPnlUSD(betUsd.toString());
                        const wonText = formatPnlUSD(x.shares ?? 0);

                        const pctText = formatPnlPercent(x.pnl_rate ?? 0);

                        return (
                            <div key={x.conditionId} className="flex w-full items-center gap-2">
                                <div className="size-11 overflow-hidden rounded-[10px] bg-lightBg">
                                    <Image
                                        src={x.image}
                                        alt={x.conditionId}
                                        width={44}
                                        height={44}
                                        className="size-full object-cover"
                                    />
                                </div>
                                <div className="flex min-w-0 flex-1 flex-col justify-center">
                                    <div className="line-clamp-1 text-sm font-medium leading-5 text-ui-v2-text-tertiary">
                                        {x.title}
                                    </div>
                                    <div className="text-base font-semibold leading-6">
                                        <Trans>
                                            {betText} • Won{' '}
                                            <span className="font-mono text-ui-v2-text-success">
                                                {wonText}({pctText})
                                            </span>
                                        </Trans>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="flex items-center gap-3">
                    <Button
                        type="button"
                        size="lg"
                        variant="primary"
                        className="h-10 flex-1 rounded-full bg-ui-v2-action-neutral text-ui-v2-text-on-primary shadow-none hover:bg-ui-v2-action-neutral/90"
                        loading={isPending}
                        disabled={!claimItems.length}
                        onClick={() => mutate()}
                    >
                        <Trans>Claim winnings</Trans>
                    </Button>
                    {sharePayload ? (
                        <>
                            <button
                                type="button"
                                aria-label={t`Share`}
                                onClick={() => setOpen(true)}
                                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ui-v2-surface-elevated text-ui-v2-text-primary"
                            >
                                <ShareIcon width={16} height={16} />
                            </button>
                            <PositionShareSheet payload={sharePayload} open={open} onOpenChange={setOpen} />
                        </>
                    ) : null}
                </div>
            </div>
        </DialogOrDrawerContent>
    );
}

function formatPnlPercent(rate: number): string {
    const text = formatPercentRateMin(rate, { decimals: 2, minPercent: 0.01 });
    if (rate <= 0 || text.startsWith('+') || text.startsWith('-')) return text;
    return `+${text}`;
}
