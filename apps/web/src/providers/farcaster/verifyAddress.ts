import { ClickOrigin, Source } from '@dimensiondev/enums';
import { mainnet } from 'viem/chains';
import type { Connector } from 'wagmi';

import { wagmiConfig } from '#/configs/wagmiClient.js';
import { Protocol } from '#/constants/farcaster.js';
import { getSessionsFromStorageBySource } from '#/helpers/getSessionFromStorage.js';
import { getWalletClientRequired } from '#/helpers/getWalletClientRequired.js';
import { addVerifiedAddress } from '#/providers/farcaster/addVerifiedAddress.js';
import {
    createEthereumVerificationMessage,
    createSolanaVerificationMessage,
} from '#/providers/farcaster/createVerificationMessage.js';
import { getEthereumBlockHash, getSolanaBlockHash } from '#/providers/farcaster/getBlockHash.js';
import type { FarcasterSession } from '#/providers/farcaster/Session.js';
import { getWalletAdaptorRequired } from '#/providers/solana/getWalletAdapter.js';

/**
 * Verify an Ethereum address for Farcaster
 * @param fid - Farcaster ID
 * @param account - Optional account address to use for verification
 * @param connector - Optional connector that owns the account (avoids resolving against wagmi's current connector)
 * @returns The verified Ethereum address
 */
export async function verifyEthereumAddress(
    fid: string,
    account?: `0x${string}`,
    connector?: Connector,
): Promise<string> {
    const blockHash = await getEthereumBlockHash();

    const clientParameters =
        account || connector
            ? {
                  ...(account ? { account } : undefined),
                  ...(connector ? { connector } : undefined),
              }
            : undefined;
    const walletClient = await getWalletClientRequired(wagmiConfig, clientParameters, {
        origin: ClickOrigin.Settings,
    });
    const address = walletClient.account.address.toLowerCase() as `0x${string}`;
    const typedData = createEthereumVerificationMessage({
        fid,
        address,
        blockHash,
        network: mainnet.id,
    });
    const signature = await walletClient.signTypedData({
        domain: typedData.domain,
        types: typedData.types,
        primaryType: typedData.primaryType,
        message: typedData.message,
    });

    const session = getSessionsFromStorageBySource(Source.Farcaster).find((x) => x.profileId === fid) as
        | FarcasterSession
        | undefined;
    await addVerifiedAddress(
        {
            address,
            blockHash,
            signature: signature.toString(),
            protocol: Protocol.ETHEREUM,
        },
        session,
    );
    return address;
}

/**
 * Verify a Solana address for Farcaster
 * @param fid - Farcaster ID
 * @returns The verified Solana address
 */
export async function verifySolanaAddress(fid: string): Promise<string> {
    const blockHash = await getSolanaBlockHash();

    const adapter = await getWalletAdaptorRequired({
        origin: ClickOrigin.Settings,
    });
    const address = adapter.publicKey.toBase58();
    const message = createSolanaVerificationMessage({
        fid,
        address,
        blockHash,
    });
    const signature = Buffer.from(await adapter.signMessage(new TextEncoder().encode(message))).toString('hex');

    const session = getSessionsFromStorageBySource(Source.Farcaster).find((x) => x.profileId === fid) as
        | FarcasterSession
        | undefined;
    await addVerifiedAddress(
        {
            address,
            blockHash,
            signature,
            protocol: Protocol.SOLANA,
        },
        session,
    );
    return address;
}
