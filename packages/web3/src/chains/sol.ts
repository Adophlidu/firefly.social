export const solana = {
    id: 101,
    name: 'Solana',
};

/**
 * Firefly's backend identifies Solana mainnet by its SLIP-44 coin type rather than by `solana.id`,
 * so both numbers reach the app and every lookup keyed on a chain id has to accept the pair.
 */
export const SOLANA_BACKEND_CHAIN_ID = 501;

export const solanaTestnet = {
    id: 102,
    name: 'Solana Testnet',
};

export const solanaDevnet = {
    id: 103,
    name: 'Solana Devnet',
};

export const solanaChains = [solana, solanaTestnet, solanaDevnet] as const;

export const SOLANA_CHAIN_IDS = solanaChains.map((chain) => chain.id);

export const solanaVisibleChains = [solana] as const satisfies ReadonlyArray<(typeof solanaChains)[number]>;

export type SolanaChainId = (typeof solanaChains)[number]['id'];
