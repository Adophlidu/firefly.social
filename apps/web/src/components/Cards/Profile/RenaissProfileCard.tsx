'use client';

import CardsLogo from '@dimensiondev/assets/cards-menu.png';
import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { useRenaissProfileSummary } from '#/components/Cards/Profile/hooks/useRenaissProfileSummary.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { Image } from '#/esm/Image.js';
import { useRenaissUser } from '#/hooks/cards/useRenaissUser.js';

interface RenaissProfileCardProps {
    address: string;
}

const RenaissProfileCardContent = memo(function RenaissProfileCardContent({ safe }: { safe: string }) {
    const { portfolioText, cardsCountText } = useRenaissProfileSummary(safe);

    return (
        <div className="flex flex-col gap-3 rounded-xl bg-primaryBottom p-3 md:flex-row">
            <div className="flex min-w-0 flex-1 shrink-0 items-center gap-2 text-main">
                {/* The design's mark: the coloured Renaiss logo on a black disc. */}
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-black">
                    <Image src={CardsLogo} width={20} height={20} alt="" className="size-5" />
                </span>
                <div className="flex h-9 min-w-0 flex-1 flex-col items-start">
                    <div className="w-full shrink-0 truncate text-sm font-semibold">
                        <Trans>Renaiss</Trans>
                    </div>
                    <div className="flex items-center text-[13px] font-medium text-second">
                        {formatAddressEthereum(safe, 4, 2)}
                        <CopyTextButton className="ml-2 text-second" size="sm" text={safe} />
                    </div>
                </div>
            </div>
            <div className="flex min-w-0 flex-1 shrink-0 justify-between gap-3 pl-10 md:pl-0">
                <div className="flex h-9 flex-1 shrink-0 flex-col items-start justify-between gap-1">
                    <div className="text-xs text-second">
                        <Trans>Portfolio</Trans>
                    </div>
                    <div className="text-sm font-semibold text-main">{portfolioText}</div>
                </div>
                <div className="flex h-9 flex-1 shrink-0 flex-col items-end justify-between gap-1">
                    <div className="text-xs text-second">
                        <Trans>Cards</Trans>
                    </div>
                    <div className="text-sm font-semibold text-main">{cardsCountText}</div>
                </div>
            </div>
        </div>
    );
});

/**
 * Renaiss (Cards) row of the wallet profile card: the hosted EOA address, Portfolio (cash + BBBV of the
 * owned cards) and the card count. Renders nothing while loading, on error, or when the wallet has
 * no Renaiss account, like `HyperliquidProfileCard`, and always while the Cards flag is off.
 */
export const RenaissProfileCard = memo<RenaissProfileCardProps>(function RenaissProfileCard({ address }) {
    const { accountAddress } = useRenaissUser(address);
    if (!FEATURE_FLAGS.cards || !accountAddress) return null;

    return <RenaissProfileCardContent safe={accountAddress} />;
});
