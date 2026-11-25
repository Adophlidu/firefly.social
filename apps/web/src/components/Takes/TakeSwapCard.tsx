'use client';

import { SwapAccessPath } from '@dimensiondev/enums';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { ChainIcon } from '@dimensiondev/ui/ChainIcon';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';

import { SwapActivityHeader } from '#/components/Swap/SwapActivityHeader.js';
import { TakeTraderRow } from '#/components/Takes/TakeTraderRow.js';
import { SwapButton } from '#/components/TokenProfile/SwapButton.js';
import type { Ltp1Context } from '#/helpers/ltp1Contexts.js';
import { resolveLtp1EvmChainId, toLtp1SwapSentence } from '#/helpers/ltp1Takes.js';
import { stopPropagation } from '#/helpers/stopEvent.js';

type TokenSwapContext = Extract<Ltp1Context, { type: 'token-swap' }>;

/** A quoted swap: trader row and the swap activity sentence, `Trade` opening the swap with the same pair. */
export const TakeSwapCard = memo(function TakeSwapCard({ context }: { context: TokenSwapContext }) {
    const sentence = useMemo(() => toLtp1SwapSentence(context), [context]);
    const fromChainId = resolveLtp1EvmChainId(context.fromAsset.assetId);
    const toChainId = resolveLtp1EvmChainId(context.toAsset.assetId);
    const wallet = context.creatorIdentities?.wallet.senderWallet ?? '';

    // The swap widget only takes EVM chains here; other networks keep the sentence without Trade.
    const action =
        fromChainId && toChainId ? (
            <div onClick={stopPropagation}>
                <SwapButton
                    loginRequired
                    className="!ml-0 flex items-center gap-0.5 !rounded-lg bg-transparent !p-0 !pr-1.5 !text-xs !font-normal !leading-[14px] !text-commonWarn"
                    swapProps={{
                        entry: SwapAccessPath.CopyTrade,
                        chainId: fromChainId,
                        fromToken: sentence.activity.from_token.address || undefined,
                        toToken: sentence.activity.to_token.address || undefined,
                        toChainId,
                    }}
                >
                    <LightningIcon variant="filled" color="#ffb100" width={28} height={28} className="p-1" />
                    <Trans>Trade</Trans>
                </SwapButton>
            </div>
        ) : null;

    return (
        <div className="flex flex-col gap-1.5" data-testid="take-card-token-swap">
            {wallet ? (
                <TakeTraderRow
                    wallet={wallet}
                    creatorIdentities={context.creatorIdentities}
                    time={context.timestamp}
                    platformIcon={fromChainId ? <ChainIcon chainId={fromChainId} size={15} /> : null}
                    action={action}
                />
            ) : (
                <div className="flex justify-end">{action}</div>
            )}
            <SwapActivityHeader
                activity={sentence.activity}
                presentation={sentence.presentation}
                className="leading-7"
            />
        </div>
    );
});
