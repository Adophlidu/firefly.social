import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';

interface Options {
    currentIsManager: boolean;
    lensSigner: string | null;
    privyAddress: string | null;
}

export function resolvePollWalletType({
    currentIsManager,
    lensSigner,
    privyAddress,
}: Options): 'current' | 'privy' | undefined {
    if (currentIsManager) return 'current';
    if (lensSigner && privyAddress && isSameEthereumAddress(lensSigner, privyAddress)) return 'privy';
    return;
}
