import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { type Address, type Hex, isAddress, isHex } from 'viem';

import { decodeFreeGasTxType } from '#/helpers/freeGas/decodeFreeGasTxType.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

export interface SponsorableHostTransaction {
    txType: FreeGasTxType;
    data: Hex;
    from: Address;
    to: Address;
}

/**
 * The preconditions for submitting a host-relayed transaction through the
 * gas-sponsoring relay: a recognised selector, hex calldata and valid `to` /
 * `from` (defaulting to the connected wallet). Null when any of them fails, or
 * when `from` is not the connected wallet: the relay only submits the embedded
 * wallet's own transactions.
 */
export function parseSponsorableHostTransaction(
    rawTx: { from?: string; to?: string; data?: unknown },
    walletAddress: string,
): SponsorableHostTransaction | null {
    const data = typeof rawTx.data === 'string' && isHex(rawTx.data) ? rawTx.data : undefined;
    const txType = decodeFreeGasTxType(data);
    const from = rawTx.from ?? walletAddress;
    const to = rawTx.to;
    if (txType === null || !data || !to || !isAddress(to) || !isAddress(from)) return null;
    if (!isSameEthereumAddress(from, walletAddress)) return null;
    return { txType, data, from, to };
}

/**
 * Transfers and red packets get a dedicated confirmation (HostTransactionReviewModal)
 * before they reach the relay, so the generic sign-request review would only be a
 * duplicate prompt for them. Approvals have their own flow and never land here.
 */
export function shouldDeferToHostTransactionReview(
    rawTx: { from?: string; to?: string; data?: unknown },
    walletAddress: string,
): boolean {
    const parsed = parseSponsorableHostTransaction(rawTx, walletAddress);
    return parsed?.txType === FreeGasTxType.TokenTransfer || parsed?.txType === FreeGasTxType.RedpacketSend;
}
