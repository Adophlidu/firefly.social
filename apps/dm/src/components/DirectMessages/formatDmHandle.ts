/** Matches an EVM address; Orb hands back the checksummed or lowercase form interchangeably. */
const EVM_ADDRESS_REGEX = /^0x[\da-f]{40}$/i;

/**
 * Orb member profiles fall back to the wallet address when the peer has no Lens handle. An address
 * must not be presented as an '@handle', so format it as a short address instead.
 *
 * The address check is a local regex rather than `@dimensiondev/web3/utils`: that entry point is a
 * prebuilt bundle pulling viem and wagmi in, which would be by far the heaviest dependency in this
 * app for one display helper. DM only ever sees a Lens handle or an EVM address here.
 */
export function formatDmHandle(handle: string | undefined | null) {
    const trimmedHandle = handle?.trim();
    if (!trimmedHandle) return '';
    if (!EVM_ADDRESS_REGEX.test(trimmedHandle)) return `@${trimmedHandle}`;
    return `${trimmedHandle.slice(0, 6)}...${trimmedHandle.slice(-4)}`;
}
