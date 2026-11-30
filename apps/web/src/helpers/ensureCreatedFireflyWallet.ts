import { ensureMyPrivyWallets } from '#/helpers/queryMyPrivyWallets.js';

export async function ensureCreatedFireflyWallet(platform: 'eth' | 'solana' = 'eth') {
    const wallets = await ensureMyPrivyWallets();
    const address = platform === 'eth' ? wallets.evm : wallets.solana;
    return address ? { platform, address } : undefined;
}
