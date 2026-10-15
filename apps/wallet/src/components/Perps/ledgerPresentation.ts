import type { PerpsClient } from '@dimensiondev/perps-core';
import { formatPerpsUsd } from '@dimensiondev/perps-core/utils';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import BigNumber from 'bignumber.js';

export type LedgerUpdate = Awaited<ReturnType<PerpsClient['info']['userNonFundingLedgerUpdates']>>[number];

/**
 * Presentation of a ledger update for the Account Activities tab: a signed USD
 * amount plus whether it left the perps account. The Relay withdraw leg moves
 * funds out through a Hyperliquid `usdSend` to the bridge's account, which the
 * ledger records as a `send` naming the sender in `user` — so transfer-style
 * updates only count as withdrawals when `owner` is that sender.
 */
export function ledgerPresentation(update: LedgerUpdate, owner: string | undefined) {
    const { delta } = update;
    const amount =
        'usdc' in delta
            ? delta.usdc
            : 'usdcValue' in delta
              ? delta.usdcValue
              : 'amount' in delta
                ? delta.amount
                : 'netWithdrawnUsd' in delta
                  ? delta.netWithdrawnUsd
                  : 'accountValue' in delta
                    ? delta.accountValue
                    : '0';
    const isOutboundTransfer =
        (delta.type === 'send' ||
            delta.type === 'internalTransfer' ||
            delta.type === 'subAccountTransfer' ||
            delta.type === 'spotTransfer') &&
        isSameAddress(delta.user, owner);
    const isWithdrawal =
        isOutboundTransfer ||
        delta.type === 'withdraw' ||
        delta.type === 'vaultWithdraw' ||
        (delta.type === 'accountClassTransfer' && !delta.toPerp) ||
        (delta.type === 'cStakingTransfer' && !delta.isDeposit) ||
        (delta.type === 'borrowLend' && delta.operation === 'withdraw');

    return {
        amount: formatPerpsUsd(new BigNumber(amount).abs().multipliedBy(isWithdrawal ? -1 : 1), { signed: true }),
        isWithdrawal,
    };
}
