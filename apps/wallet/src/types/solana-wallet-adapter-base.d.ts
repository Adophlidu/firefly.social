import type { WalletAdapterEvents } from '@solana/wallet-adapter-base';

declare module '@solana/wallet-adapter-base' {
    interface BaseWalletAdapter {
        emit<Event extends keyof WalletAdapterEvents>(
            event: Event,
            ...args: Parameters<WalletAdapterEvents[Event]>
        ): boolean;
    }
}
