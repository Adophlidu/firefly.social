import { formatAddress, isValidAddressEthereum } from '@dimensiondev/web3/utils';

// Orb member profiles fall back to the wallet address when the peer has no Lens handle. An address
// must not be presented as an '@handle', so format it as a short address instead.
export function formatDmHandle(handle: string | undefined | null) {
    const trimmedHandle = handle?.trim();
    if (!trimmedHandle) return '';
    return isValidAddressEthereum(trimmedHandle) ? formatAddress(trimmedHandle, 4) : `@${trimmedHandle}`;
}
