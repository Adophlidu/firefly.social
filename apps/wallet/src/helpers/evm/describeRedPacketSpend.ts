import { t } from '@lingui/core/macro';
import { formatEther } from 'viem';

import type { RedPacketCreateCall } from '#/helpers/evm/redPacketCalldata.js';
import { formatTokenAmount } from '#/helpers/swap/formatSwapAmount.js';

export interface RedPacketSpend {
    /** Native amount the transaction really sends; set for a native drop only. */
    amountLabel?: string;
    /** Native value an ERC-20 drop also sends; set only when it is non-zero. */
    valueLabel?: string;
    /** Shown when the calldata and the transaction value disagree. */
    warning?: string;
}

function parseValue(value: string | undefined): bigint {
    try {
        return BigInt(value ?? '0');
    } catch {
        return 0n;
    }
}

/**
 * What a Lucky Drop creation actually spends in native currency. The amount comes
 * from the transaction `value`, never from the calldata alone, so a host cannot
 * understate the spend; a mismatch between the two produces a warning.
 */
export function describeRedPacketSpend(
    redPacket: Pick<RedPacketCreateCall, 'tokenType' | 'totalAmount'>,
    value: string | undefined,
    nativeSymbol: string,
): RedPacketSpend {
    const sent = parseValue(value);
    const format = (amount: bigint) => `${formatTokenAmount(formatEther(amount))} ${nativeSymbol}`.trim();
    const sentLabel = format(sent);

    if (redPacket.tokenType === 0) {
        if (sent === redPacket.totalAmount) return { amountLabel: sentLabel };
        const declaredLabel = format(redPacket.totalAmount);
        return {
            amountLabel: sentLabel,
            warning: t`Calldata says ${declaredLabel} but the transaction sends ${sentLabel}`,
        };
    }

    if (sent === 0n) return {};
    return { valueLabel: sentLabel, warning: t`This transaction also sends ${sentLabel}` };
}
