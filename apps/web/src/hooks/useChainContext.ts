import { NetworkType } from '@dimensiondev/enums';
import { unreachable } from '@dimensiondev/utils/unreachable';
import { solana } from '@dimensiondev/web3/chains/sol';
import { EthChainResolver } from '@dimensiondev/web3/resolvers/eth';
import { mainnet } from 'viem/chains';
import { useChainId, useConnection } from 'wagmi';

import { useSolanaWalletProvider } from '#/hooks/useSolanaWalletProvider.js';

export interface ChainContextOverrides {
    chainId?: number;
    account?: string;
    networkType?: NetworkType;
}

export function useChainContext(overrides?: ChainContextOverrides) {
    const account = useConnection();
    const chainId = useChainId();

    const walletProvider = useSolanaWalletProvider();

    const isEIP1559 = EthChainResolver.isFeatureSupported(chainId, 'EIP1559') ? 'eip1559' : 'legacy';
    const networkType = overrides?.networkType ?? NetworkType.Ethereum;

    switch (networkType) {
        case NetworkType.Ethereum:
            return {
                account: overrides?.account ?? account.address ?? '',
                chainId: overrides?.chainId ?? chainId ?? mainnet.id,
                isEIP1559,
            };
        case NetworkType.Solana:
            return {
                account: overrides?.account ?? walletProvider?.publicKey?.toBase58() ?? '',
                chainId: overrides?.chainId ?? solana.id,
            };
        default:
            unreachable(networkType);
    }
}
