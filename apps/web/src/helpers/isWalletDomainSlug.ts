import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { isValidWalletDomain } from '@dimensiondev/web3/utils/isValidDomain';

export function normalizeWalletDomainSlug(raw: string): string {
    if (!raw) return '';
    let decoded = raw;
    try {
        decoded = decodeURIComponent(raw);
    } catch {
        // Keep raw input if percent-encoding is malformed.
    }

    return decoded.trim().toLowerCase();
}

/**
 * Returns true when a `/profile/wallet/[id]` route segment looks like a supported
 * Web3 domain slug (e.g. `vitalik.eth`, `cz.bnb`, `toly.sol`, `jesse.base.eth`)
 * rather than an EVM/Solana address or arbitrary path string.
 */
export function isWalletDomainSlug(id?: string): boolean {
    if (!id) return false;
    if (isValidAddressEthereum(id) || isValidAddressSolana(id)) return false;

    return isValidWalletDomain(normalizeWalletDomainSlug(id));
}
