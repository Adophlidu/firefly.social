import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { TokenIcon } from '#/components/TokenIcon.js';
import { RENAISS_NETWORK } from '#/constants/cards.js';
import { resolveCardsTransferToken } from '#/helpers/transfer/cardsTransfer.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { useSwapTokenDetail } from '#/hooks/swap/useSwapTokenDetail.js';
import { getRenaissFundingQueryOptions } from '#/queries/renaiss/getRenaissFundingQueryOptions.js';

const ICON_SIZE = 16;
const BADGE_SIZE = 8;

/**
 * The token the Cards cash is held in, beside the Cash label (FW-8481, Figma 1236:35701): the USDT
 * logo with the chain badge. Renders nothing while the token is unknown (testnet without an account).
 */
export const CardsCashTokenIcon = memo(function CardsCashTokenIcon() {
    const { accountAddress } = useRenaissAccount();
    const { data: funding } = useQuery(getRenaissFundingQueryOptions(accountAddress));
    const token = resolveCardsTransferToken({ funding, network: RENAISS_NETWORK });
    const { data: detail } = useSwapTokenDetail({ address: token?.address, chainId: token?.chainId });

    if (!token) return null;

    return (
        <TokenIcon
            // The badge hangs half its width outside the icon; the margin keeps it off the amount.
            className="mr-1 shrink-0"
            size={ICON_SIZE}
            badgeSize={BADGE_SIZE}
            chainId={token.chainId}
            icon={detail?.logoURI}
            symbol={detail?.symbol ?? token.symbol}
        />
    );
});
