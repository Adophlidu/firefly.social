import { formatTokenAddress } from '@dimensiondev/web3/utils/formatAddress';
import { Trans } from '@lingui/react/macro';
import { DollarSign, Globe, Target, Wallet } from 'lucide-react';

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
    /** Picked recipient address; its node carries the truncated-address pill. */
    recipientAddress?: string;
}) {
    return [
        {
            key: 'token',
            label: token?.symbol ?? <Trans>Token</Trans>,
            content: token ? (
                <TokenIcon size={20} disableBadge icon={token.logoUrl} symbol={token.symbol} name={token.name} />
            ) : null,
            icon: <Target size={16} strokeWidth={1.5} aria-hidden />,
        },
        {
            key: 'network',
            label: chainName ?? <Trans>Network</Trans>,
            content: chainId ? (
                <span className="flex size-5 items-center justify-center rounded-full bg-white">
                    <ChainIcon chainId={chainId} size={16} />
                </span>
            ) : null,
            icon: <Globe size={16} strokeWidth={1.5} aria-hidden />,
        },
        {
            key: 'recipient',
            label: <Trans>Recipient</Trans>,
            content: recipientAddress ? (
                <span className="flex h-6 items-center rounded-full bg-white px-2 font-mono text-[10px] text-neutral-900">
                    {formatTokenAddress(recipientAddress)}
                </span>
            ) : null,
            icon: <Wallet size={16} strokeWidth={1.5} aria-hidden />,
        },
        {
            key: 'amount',
            label: <Trans>Amount</Trans>,
            content: null,
            icon: <DollarSign size={16} strokeWidth={1.5} aria-hidden />,
        },
    ];
}
