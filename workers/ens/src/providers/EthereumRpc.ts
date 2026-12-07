import { createPublicClient, fallback, http } from 'viem';
import { mainnet } from 'viem/chains';

import type { LookupProvider } from '#/types.js';

const PUBLIC_RPC_URLS = ['https://ethereum-rpc.publicnode.com', 'https://eth.drpc.org'];
const RPC_TIMEOUT = 5_000;

/** Reads the address record from the ENS contracts at the latest block, with no index or cache in between. */
class EthereumRpcProvider implements LookupProvider {
    id = 'rpc';

    async lookup(domain: string, rpcUrl?: string): Promise<string | undefined> {
        const urls = rpcUrl ? [rpcUrl, ...PUBLIC_RPC_URLS] : PUBLIC_RPC_URLS;
        const client = createPublicClient({
            chain: mainnet,
            transport: fallback(
                urls.map((url) => http(url, { timeout: RPC_TIMEOUT, retryCount: 0 })),
                { retryCount: 0 },
            ),
        });

        try {
            const address = await client.getEnsAddress({ name: domain });
            return address?.toLowerCase();
        } catch (error) {
            // viem puts the RPC URL, and so its key, in the error message; keep it out of the response and logs.
            console.error(
                `[EthereumRpc] Failed to resolve ${domain}: ${error instanceof Error ? error.name : 'Unknown'}`,
            );
            throw new Error('Failed to resolve the domain onchain');
        }
    }
}

export const EthereumRpc = new EthereumRpcProvider();
