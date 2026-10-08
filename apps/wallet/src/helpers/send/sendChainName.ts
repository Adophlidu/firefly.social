import { visibleChains } from '@dimensiondev/web3/chains/eth';
import { solana } from '@dimensiondev/web3/chains/sol';

/** Display name of a chain the embedded wallet's assets live on. */
export function sendChainName(chainId: number): string {
    return chainId === solana.id ? 'Solana' : (visibleChains.find((chain) => chain.id === chainId)?.name ?? '');
}
