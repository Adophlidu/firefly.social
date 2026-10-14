import type { Connector } from '@reown/appkit-controllers';

/**
 * Phantom's Solana connector is registered from the wallet-standard registry
 * only when the extension actually injects into this frame; its id may be the
 * rdns, the wallet name or an explorer UUID depending on who registered it.
 */
export function isPhantomConnector(id: string | undefined, name?: string | null) {
    return /phantom/i.test(`${id ?? ''} ${name ?? ''}`);
}

/**
 * Match the installed EVM connector for a wallet rdns. MIPD registers every
 * EIP-6963 wallet with id = rdns; connectors announced through a provider's
 * info carry it on info.rdns instead.
 */
export function findEvmWalletConnector(connectors: Connector[], walletId: string): Connector | null {
    return (
        connectors.find(
            (connector) =>
                connector.chain === 'eip155' && (connector.id === walletId || connector.info?.rdns === walletId),
        ) ?? null
    );
}

/**
 * Wallet rdns ids that actually have a connector in this frame: EVM extensions
 * through MIPD (id = rdns), Phantom through its Solana adapter.
 */
export function installedWalletIds(connectors: Connector[]): Set<string> {
    const ids = new Set<string>();

    for (const connector of connectors) {
        if (connector.chain === 'eip155') {
            ids.add(connector.info?.rdns ?? connector.id);
        } else if (connector.chain === 'solana' && isPhantomConnector(connector.id, connector.name)) {
            ids.add('app.phantom');
        }
    }

    return ids;
}

/**
 * Wait for an account that was not there before `connectExternal` was called.
 * The call resolves before the adapter's async accountChanged lands — and it
 * also resolves when nothing ever connected (the extension never injected into
 * this frame, FW-8241) — so the address diff, not the call itself, decides
 * success. Stops polling once the page is gone.
 */
export async function waitForNewAccount(
    known: Set<string>,
    timeoutMs: number,
    isActive: () => boolean,
    getAddresses: () => string[],
) {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
        if (!isActive()) return false;
        const arrived = getAddresses().some((address) => !known.has(address));
        if (arrived || Date.now() >= deadline) return arrived;
        await new Promise((resolve) => setTimeout(resolve, 150));
    }
}
