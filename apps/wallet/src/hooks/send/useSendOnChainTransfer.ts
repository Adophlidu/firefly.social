import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { NetworkType } from '@dimensiondev/enums';
import { useCallback, useMemo } from 'react';
import { useConnections } from 'wagmi';

import { privySolanaProvider } from '#/connectors/PrivySolanaWalletAdapter.js';
import { resolveEvmConnector, switchEvmConnectorChain } from '#/helpers/resolveEvmConnector.js';
import { resolveSwapEvmSigningWallet } from '#/helpers/swap/resolveSwapSigningWallet.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import { EthereumTransfer } from '#/providers/ethereum/Transfer.js';
import { SolanaTransfer } from '#/providers/solana/Transfer.js';
import type { Token, TransferProvider } from '#/providers/types/Transfer.js';

/**
 * The on-chain half every Send shares: the embedded wallet (the EOA) pays the
 * recipient directly — the tokens account's whole send, and leg B of a
 * Predictions/Perps composite. Resolves to the transaction hash.
 */
export function useSendOnChainTransfer() {
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();
    const connections = useConnections();
    const solanaTransfer = useMemo(() => new SolanaTransfer(privySolanaProvider), []);

    return useCallback(
        async ({ token, to, amount }: { token: Token; to: string; amount: string }): Promise<string> => {
            if (!evmAddress || !solanaAddress) throw new Error('Wallet not connected');

            if (token.networkType === NetworkType.Solana) {
                return solanaTransfer.transfer({ token, to, amount });
            }
            // The embedded wallet signs; its connector's chain is aligned with the
            // token first so the signature prompt does not mislead.
            const signingWallet = resolveSwapEvmSigningWallet(connections, evmAddress, { preferEmbedded: true });
            const connector = signingWallet ? await resolveEvmConnector(evmAddress, PRIVY_CONNECTOR_ID) : null;
            if (signingWallet && connector) {
                await switchEvmConnectorChain(connector, token.chainId);
            }
            return (EthereumTransfer as TransferProvider).transfer({
                token,
                to,
                amount,
                connector: connector ?? undefined,
            });
        },
        [connections, evmAddress, solanaAddress, solanaTransfer],
    );
}
