import { isSameEthereumAddress, isSameSolanaAddress } from '#/utils/isSameAddress.js';

export function isSameConnectionAddress(platform: 'eth' | 'solana', address: string, otherAddress: string) {
    switch (platform) {
        case 'eth':
            return isSameEthereumAddress(address, otherAddress);
        case 'solana':
            return isSameSolanaAddress(address, otherAddress);
        default:
            return false;
    }
}
