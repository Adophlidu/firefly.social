import { visibleChains } from '@dimensiondev/web3/chains/eth';
import { solana } from '@dimensiondev/web3/chains/sol';

/** Display name of a chain the embedded wallet's assets live on. */
export function sendChainName(chainId: number, fallback?: string): string {
    if (chainId === solana.id) return 'Solana';
    // A chain outside the wallet's list (the Cards account's testnet, BSC Chapel) keeps the name its row carries.
    return visibleChains.find((chain) => chain.id === chainId)?.name ?? fallback ?? '';
}
