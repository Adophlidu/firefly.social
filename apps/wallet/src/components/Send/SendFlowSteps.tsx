import { DollarIcon } from '@dimensiondev/icons/DollarIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { TargetIcon } from '@dimensiondev/icons/TargetIcon';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { getSquareChainIcon } from '@dimensiondev/ui/SquareChainIcon';
import { formatTokenAddress } from '@dimensiondev/web3/utils/formatAddress';
import { Trans } from '@lingui/react/macro';

import { ChainIcon } from '#/components/ChainIcon.js';
import { TokenIcon } from '#/components/TokenIcon.js';

/** Token identity the stepper renders on a completed Token step. */
export interface SendStepToken {
    symbol: string;
    name: string;
    logoUrl: string;
}

/**
 * The Send wizard's four nodes (Figma 2290:5048): a completed node carries its
 * chosen mark — the token logo, the chain mark, the truncated recipient — while
 * empty nodes fall back to their step glyph. Read by every page of the flow via
 * FlowStepper; mount inside a `.ui-v2` scope.
 */
export function buildSendFlowSteps({
    token,
    chainId,
    chainName,
    recipientAddress,
}: {
    /** Picked token (the draft between Select Token and Select Network counts too). */
    token?: SendStepToken | null;
    /** Picked chain; its node carries the chain mark and `chainName` label. */
    chainId?: number;
    chainName?: string;
    /** Picked recipient address; its label shows the truncated address. */
    recipientAddress?: string;
}) {
    return [
        {
            key: 'token',
            label: token?.symbol ?? <Trans>Token</Trans>,
            content: token ? (
                <TokenIcon size={20} disableBadge icon={token.logoUrl} symbol={token.symbol} name={token.name} />
            ) : null,
            icon: <TargetIcon width={16} height={16} aria-hidden />,
        },
        {
            key: 'network',
            label: chainName ?? <Trans>Network</Trans>,
            // Squircle chains carry their own tile; round fallbacks sit on a
            // white chip for contrast on the stepper pill.
            content: chainId ? (
                getSquareChainIcon(chainId) ? (
                    <ChainIcon chainId={chainId} size={16} />
                ) : (
                    <span className="flex size-5 items-center justify-center rounded-full bg-white">
                        <ChainIcon chainId={chainId} size={16} />
                    </span>
                )
            ) : null,
            icon: <GlobeIcon width={16} height={16} aria-hidden />,
        },
        {
            key: 'recipient',
            // The node keeps the WalletIcon glyph (Figma 2882:25615); the picked
            // address becomes the truncated label under it.
            label: recipientAddress ? formatTokenAddress(recipientAddress) : <Trans>Recipient</Trans>,
            icon: <WalletIcon width={16} height={16} aria-hidden />,
        },
        {
            key: 'amount',
            label: <Trans>Amount</Trans>,
            content: null,
            icon: <DollarIcon width={16} height={16} aria-hidden />,
        },
    ];
}
