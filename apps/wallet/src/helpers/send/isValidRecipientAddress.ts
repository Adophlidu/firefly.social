import { NetworkType } from '@dimensiondev/enums';
import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';

/**
 * Whether `address` is a plain on-chain address of `networkType`. Domains and
 * addresses of the other chain family are not: a recipient picked for one
 * network must be dropped when the send switches families (FW-8250).
 */
export function isValidRecipientAddress(address: string | undefined, networkType: NetworkType): boolean {
    if (!address) return false;
    return networkType === NetworkType.Solana ? isValidAddressSolana(address) : isValidAddressEthereum(address);
}
