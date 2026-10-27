/**
 * The DOM id of the FireflyWallet iframe. Lives in constants (not in
 * `components/FireflyWallet.tsx`) so modules that only need the id (iframe
 * bridge, snaps, frame swaps, connectors) do not pull the FireflyWallet
 * component — and its AppKit-controllers dependency — into their chunk.
 */
export const FIREFLY_WALLET_IFRAME_ID = `firefly-wallet-iframe`;

/** The wallet frame's source path; reassigning it to the iframe reloads the frame. */
export const FIREFLY_WALLET_IFRAME_SRC = `/wallet-iframe`;
