import { envs } from '@dimensiondev/envs/web';
import { compose } from '@dimensiondev/utils/compose';
import { createErrorResponseJson, createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import urlcat from 'urlcat';
import { mnemonicToAccount } from 'viem/accounts';
import z from 'zod/v3';

import { fetch } from '#/helpers/fetch.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { POLYMARKET_CLOB_API_DOMAIN } from '#/providers/prediction/polymarket/constants.js';

const DEFAULT_WALLET_COUNT = 3;

const CredentialsSchema = z.object({
    apiKey: z.string().min(1),
    secret: z.string().min(1),
    passphrase: z.string().min(1),
});

type PolyboltCredentials = z.infer<typeof CredentialsSchema>;

// Credentials are deterministic per wallet, so each server instance derives them once.
const cache = new Map<number, Promise<PolyboltCredentials>>();

/** CLOB L1 auth: an EIP-712 signature proving control of the wallet. */
async function createL1Headers(account: ReturnType<typeof mnemonicToAccount>) {
    const timestamp = `${Math.floor(Date.now() / 1000)}`;
    const signature = await account.signTypedData({
        domain: { name: 'ClobAuthDomain', version: '1', chainId: 137 },
        types: {
            ClobAuth: [
                { name: 'address', type: 'address' },
                { name: 'timestamp', type: 'string' },
                { name: 'nonce', type: 'uint256' },
                { name: 'message', type: 'string' },
            ],
        },
        primaryType: 'ClobAuth',
        message: {
            address: account.address,
            timestamp,
            nonce: 0n,
            message: 'This message attests that I control the given wallet',
        },
    });
    return { POLY_ADDRESS: account.address, POLY_SIGNATURE: signature, POLY_TIMESTAMP: timestamp, POLY_NONCE: '0' };
}

async function requestCredentials(mnemonic: string, addressIndex: number) {
    const account = mnemonicToAccount(mnemonic, { addressIndex });
    const url = urlcat(POLYMARKET_CLOB_API_DOMAIN, '/auth/derive-api-key');

    // Derive returns the existing key; a wallet that never had one answers 400 and is created instead.
    let response = await fetch(url, { headers: await createL1Headers(account) }, { noStrictOK: true });
    if (response.status === 400) {
        response = await fetch(
            urlcat(POLYMARKET_CLOB_API_DOMAIN, '/auth/api-key'),
            { method: 'POST', headers: await createL1Headers(account) },
            { noStrictOK: true },
        );
    }
    if (!response.ok) throw new Error(`Failed to get CLOB credentials for ${account.address}: ${response.status}`);

    return CredentialsSchema.parse(await response.json());
}

function getCredentials(mnemonic: string, addressIndex: number) {
    const cached = cache.get(addressIndex);
    if (cached) return cached;

    const pending = requestCredentials(mnemonic, addressIndex);
    cache.set(addressIndex, pending);
    pending.catch(() => cache.delete(addressIndex));
    return pending;
}

// PolyBolt authenticates each socket with CLOB L2 credentials and issues no token a server could
// hand on, so the browser needs the credentials themselves. They belong to unfunded wallets and are
// effectively public; deriving them here keeps them out of the bundle and lets them rotate by
// changing the mnemonic. A random pick spreads viewers across the wallets.
export const GET = compose(withRequestErrorHandler(), async () => {
    const mnemonic = envs.internal.POLYBOLT_MNEMONIC;
    if (!mnemonic) return createErrorResponseJson('PolyBolt credentials are not configured', { status: 503 });

    const count = envs.internal.POLYBOLT_WALLET_COUNT ?? DEFAULT_WALLET_COUNT;
    const credentials = await getCredentials(mnemonic, Math.floor(Math.random() * count));

    return createSuccessResponseJson(credentials, {
        headers: {
            'Cache-Control': 'private, no-store',
        },
    });
});
