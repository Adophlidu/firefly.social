import { isValidChainIdEthereum } from '@dimensiondev/web3/chains/isValidChainIdEthereum';
import { isValidChainIdSolana } from '@dimensiondev/web3/chains/isValidChainIdSolana';
import { EthExplorerResolver } from '@dimensiondev/web3/resolvers/eth';
import { SolanaExplorerResolver } from '@dimensiondev/web3/resolvers/solana';

export function resolveAddressLink(chainId: number, address: string) {
    if (isValidChainIdEthereum(chainId)) return EthExplorerResolver.addressLink(chainId, address);
    if (isValidChainIdSolana(chainId)) return SolanaExplorerResolver.addressLink(chainId, address);
    return '';
}
