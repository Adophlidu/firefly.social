import { NetworkType } from '@dimensiondev/enums';
import { unreachable } from '@dimensiondev/utils/unreachable';
import { solana } from '@dimensiondev/web3/chains/sol';
import { EthChainResolver } from '@dimensiondev/web3/resolvers/eth';
import { SolanaChainResolver } from '@dimensiondev/web3/resolvers/solana';
import { mainnet } from 'viem/chains';

export function getNativeToken(networkType: NetworkType, chainId?: number) {
    switch (networkType) {
        case NetworkType.Solana:
            return SolanaChainResolver.nativeCurrency(solana.id);
        case NetworkType.Ethereum:
            return EthChainResolver.nativeCurrency(chainId ?? mainnet.id);
        default:
            unreachable(networkType);
    }
}
