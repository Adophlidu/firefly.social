import { usePrivyWallets } from '#/hooks/usePrivyWallets.js';

export function usePrivyAddresses() {
    const { wallets, isLoading } = usePrivyWallets();

    return {
        evm: wallets.evm,
        solana: wallets.solana,
        isLoading,
    };
}
