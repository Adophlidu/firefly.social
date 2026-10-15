import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { getBalanceOf } from '@dimensiondev/web3/actions/getBalanceOf';
import { switchEthereumChain } from '@dimensiondev/web3/actions/switchEthereumChain';
import { waitForEthereumTransaction } from '@dimensiondev/web3/actions/waitForEthereumTransaction';
import { isGreaterThan, isLessThan, leftShift, minus, multipliedBy, rightShift } from '@dimensiondev/web3/numbers';
import { getTokenAbiForWagmi } from '@dimensiondev/web3/utils/getTokenAbiForWagmi';
import { isNativeTokenDebank } from '@dimensiondev/web3/utils/isNativeTokenDebank';
import type { Address, Hash } from 'viem';
import { encodeFunctionData, parseUnits } from 'viem';
import type { Config } from 'wagmi';
import { getAccount, getBalance, getChainId, sendTransaction, writeContract } from 'wagmi/actions';

import { config } from '#/configs/wagmiClient.js';
import { type TryFreeGasResult, tryFreeGasTransaction } from '#/helpers/freeGas/tryFreeGasTransaction.js';
import { getDefaultGas } from '#/providers/ethereum/getDefaultGas.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';
import type { Token, TransactionOptions, TransferProvider } from '#/providers/types/Transfer.js';

class EthereumTransferProvider implements TransferProvider<number, Address, Hash> {
    constructor(protected config: Config) {}

    async transfer(options: TransactionOptions<number, Address>): Promise<Address> {
        const { token } = options;
        const currentChainId = options.connector
            ? await options.connector.getChainId().catch(() => getChainId(this.config))
            : getChainId(this.config);

        if (token.chainId !== currentChainId) {
            await switchEthereumChain(this.config, token.chainId, { connector: options.connector });
        }

        const hash = this.isNativeToken(token)
            ? await this.transferNative(options)
            : await this.transferContract({ ...options, token });
        return hash;
    }

    isNativeToken(token: Pick<Token, 'id' | 'chainId'>): boolean {
        return isNativeTokenDebank(token);
    }

    /**
     * The address that will sign: the pinned connector's account, not wagmi's
     * current account — since FW-8241 an external wallet can be current while
     * the embedded wallet signs, and a `from` that mismatches the signer fails
     * the transaction.
     */
    private async resolveSignerAddress(options: TransactionOptions<number, Address>): Promise<Address | undefined> {
        if (options.account) return options.account;
        const connectorAccounts = await options.connector?.getAccounts().catch(() => undefined);
        return connectorAccounts?.[0] ?? getAccount(this.config).address;
    }

    async validateBalance(options: TransactionOptions<number, Address>): Promise<boolean> {
        const balance = await this.getAvailableBalance(options);
        return !isGreaterThan(rightShift(options.amount, options.token.decimals), balance);
    }

    async validateGas(options: TransactionOptions<number, Address>) {
        const { token } = options;
        const accountAddress = await this.resolveSignerAddress(options);
        if (!accountAddress) {
            throw new Error('Wallet not connected');
        }
        // Parallelize balance and gas estimation for better performance
        const [nativeBalance, { gas }] = await Promise.all([
            getBalance(this.config, {
                address: accountAddress,
                chainId: token.chainId,
            }),
            getDefaultGas(this.config, { ...options, account: accountAddress }),
        ]);

        return {
            isValid: !isLessThan(`${nativeBalance.value}`, `${gas}`),
            gas,
        };
    }

    async getAvailableBalance(options: TransactionOptions<number, Address>): Promise<string> {
        const { token } = options;
        const accountAddress = await this.resolveSignerAddress(options);
        if (!accountAddress) {
            throw new Error('Wallet not connected');
        }
        const rawBalance = await getBalanceOf(this.config, token.chainId, accountAddress, token.id);
        let balance = rawBalance.value.toString();
        if (this.isNativeToken(token)) {
            try {
                const { gas } = await getDefaultGas(this.config, { ...options, account: accountAddress });
                const available = minus(rawBalance.value.toString(), gas);
                balance = isLessThan(available, 0) ? '0' : available.toString();
            } catch (error) {
                // Gas estimation failed → balance is overstated (no gas deducted), which can
                // let a send/swap through that then fails on-chain. Surface the cause.
                captureException(ExceptionId.RUNTIME_ERROR, error, {
                    handler: 'Transfer.getAvailableBalance',
                    op: 'getDefaultGas',
                    chainId: token.chainId,
                });
            }
        }
        return leftShift(balance, token.decimals).toString();
    }

    private async transferNative(options: TransactionOptions<number, Address>): Promise<Address> {
        const accountAddress = await this.resolveSignerAddress(options);
        if (!accountAddress) {
            throw new Error('Wallet not connected');
        }
        const { isEIP1559, gasPrice, maxFeePerGas } = await getDefaultGas(this.config, {
            ...options,
            account: accountAddress,
        });
        const gas = multipliedBy((this.isNativeToken(options.token) ? 21000n : 50000n).toString(), '1.1').toFixed(0);
        const parameters = {
            chainId: options.token.chainId,
            account: accountAddress,
            to: options.to,
            value: parseUnits(options.amount, options.token.decimals),
            gas: BigInt(gas),
        } as const;

        if (isEIP1559) {
            return sendTransaction(this.config, {
                ...parameters,
                connector: options.connector,
                type: 'eip1559',
                maxFeePerGas,
            });
        }
        return sendTransaction(this.config, {
            ...parameters,
            connector: options.connector,
            type: 'legacy',
            gasPrice,
        });
    }

    private async transferContract(options: TransactionOptions<number, Address>): Promise<Address> {
        const accountAddress = await this.resolveSignerAddress(options);
        if (!accountAddress) throw new Error('Wallet not connected');
        const { isEIP1559, gasPrice, maxFeePerGas, maxPriorityFeePerGas } = await getDefaultGas(this.config, {
            ...options,
            account: accountAddress,
        });
        const gas = multipliedBy((this.isNativeToken(options.token) ? 21000n : 50000n).toString(), '3').toFixed(0);

        const amount = parseUnits(options.amount, options.token.decimals);

        // Free-gas: the day's first transfer of any token, then stablecoins within the day
        // quota. The relay submits through the embedded wallet only, so an external
        // signer (or an unpinned connector) must pay its own gas.
        const abi = getTokenAbiForWagmi(options.token.chainId, options.token.id);
        const calldata = encodeFunctionData({
            abi,
            functionName: 'transfer',
            args: [options.to, amount],
        });
        const result: TryFreeGasResult =
            options.connector?.id === PRIVY_CONNECTOR_ID
                ? await tryFreeGasTransaction({
                      chainId: options.token.chainId,
                      txType: FreeGasTxType.TokenTransfer,
                      from: accountAddress,
                      to: options.token.id,
                      data: calldata,
                  })
                : { type: 'fallback' };
        if (result.type === 'free-gas') return result.hash as Address;

        const parameters = {
            chainId: options.token.chainId,
            address: options.token.id,
            abi: getTokenAbiForWagmi(options.token.chainId, options.token.id),
            functionName: 'transfer',
            args: [options.to, amount],
            gas: BigInt(gas),
        } as const;

        if (isEIP1559) {
            return writeContract(this.config, {
                ...parameters,
                connector: options.connector,
                type: 'eip1559',
                gas: undefined,
                maxFeePerGas,
                maxPriorityFeePerGas,
            });
        }
        return writeContract(this.config, {
            ...parameters,
            connector: options.connector,
            type: 'legacy',
            gasPrice,
        });
    }

    async waitForTransaction(hash: string, chainId: number): Promise<void> {
        await waitForEthereumTransaction(this.config, chainId, hash as Hash);
    }
}

export const EthereumTransfer = new EthereumTransferProvider(config);
