import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';

export function isPrivyAddress(address: string) {
    // Host-side reconnect links the wallet without the iframe's bridge flag, so either
    // marker is enough to classify an address.
    const { isAuthorized, isConnected, wallets } = useFireflyWalletStore.getState();
    const allWallets = [...wallets.ethereum, ...wallets.solana];
    if ((!isAuthorized && !isConnected) || !allWallets.length) return false;

    return allWallets.some((wallet) => wallet.address.toLowerCase() === address.toLowerCase());
}
