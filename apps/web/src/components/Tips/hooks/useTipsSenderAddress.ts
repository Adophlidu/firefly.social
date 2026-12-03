import { NetworkType } from '@dimensiondev/enums';
import { useAsync } from '@dimensiondev/hooks/useAsync';
import { useConnection } from 'wagmi';

import { resolveNetworkProvider } from '#/helpers/resolveNetworkProvider.js';
import { useSolanaWalletProvider } from '#/hooks/useSolanaWalletProvider.js';

/** The connected wallet a tip on this network is paid from. */
export function useTipsSenderAddress(networkType: NetworkType | undefined) {
    const evmAccount = useConnection();
    const solanaWallet = useSolanaWalletProvider();
    const connectedAccount =
        networkType === NetworkType.Solana ? solanaWallet?.publicKey?.toBase58() : evmAccount.address;

    const { value: address, loading } = useAsync(async () => {
        if (!networkType) return;
        const account = await resolveNetworkProvider(networkType).getAccount();
        return account || connectedAccount;
    }, [networkType, connectedAccount]);

    return { address, loading };
}
