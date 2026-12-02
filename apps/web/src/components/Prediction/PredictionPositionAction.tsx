'use client';

import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { HIGHLIGHT_SOLID_CLASSES } from '@dimensiondev/ui/selectedChipClasses';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';
import urlcat from 'urlcat';

import { useOpenFireflyWallet } from '#/hooks/useOpenFireflyWallet.js';
import type { PredictionPositionDataForUI } from '#/types/prediction.js';

interface Props {
    position: PredictionPositionDataForUI;
}

const MIN_SELLABLE_SHARES = 0.01;

export const PredictionPositionAction = memo<Props>(function PredictionPositionAction({ position }) {
    const openFireflyWallet = useOpenFireflyWallet();

    return (
        <div className="flex flex-1 items-center justify-end empty:hidden">
            {position.isClaimable && position.isWin ? (
                <ClickableButton
                    className="box-border h-8 w-[128px] whitespace-nowrap rounded-lg bg-successSolid py-2 text-xs text-white"
                    onClick={() => {
                        // Only identifiers travel in the URL; the wallet re-fetches the
                        // position so a crafted link cannot drive the claim payload.
                        // Values stay raw: the wallet's NAVIGATE handler hands them to its
                        // router as strings, and the router itself quotes the all-digit
                        // token id so it survives the JSON round trip. Quoting here too
                        // would double-quote it and match no position.
                        openFireflyWallet({
                            path: urlcat('/bet/position', {
                                conditionId: position.conditionId,
                                ...(position.tokenId ? { tokenId: position.tokenId } : {}),
                                action: 'claim-proceeds',
                            }),
                        });
                    }}
                >
                    <Trans>Claim winnings</Trans>
                </ClickableButton>
            ) : !position.isClaimable && position.shares && position.shares >= MIN_SELLABLE_SHARES ? (
                <ClickableButton
                    className={`box-border h-8 w-full whitespace-nowrap rounded-lg py-2 text-xs md:w-[128px] ${HIGHLIGHT_SOLID_CLASSES}`}
                    onClick={() => {
                        const outcomeIndex = position.outcomeIndex ?? 0;
                        const params = new URLSearchParams();
                        params.set('side', 'sell');
                        params.set('outcome', String(outcomeIndex));
                        if (position.conditionId) params.set('conditionId', position.conditionId);
                        openFireflyWallet({
                            path: `/bet/event/${encodeURIComponent(position.marketSlug)}?${params.toString()}`,
                        });
                    }}
                >
                    <Trans>Sell</Trans>
                </ClickableButton>
            ) : null}
        </div>
    );
});
