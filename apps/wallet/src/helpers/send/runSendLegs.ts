import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import type { LegResult, TransferAccountLegs, TransferTokenRef } from '#/helpers/transfer/accounts/types.js';
import {
    clampAmountToDelivered,
    readTokenBalance,
    type TokenBalanceArgs,
} from '#/helpers/transfer/clampAmountToDelivered.js';

export type SendRunOutcome =
    /** Both legs settled; `amount` is what leg B actually sent, `hash` its transaction. */
    | { kind: 'done'; hash: string; amount: string }
    /** The withdraw failed: no money moved, and the account has already told the user why. */
    | { kind: 'failed'; error: unknown }
    /** The withdraw did not settle outright (delayed/pending): its funds are on their way to the Tokens account. */
    | { kind: 'stopped-after-withdraw'; leg: LegResult }
    /** The withdraw delivered but the on-chain send failed: the funds sit safely in the EOA. */
    | { kind: 'transfer-failed-after-withdraw'; error: unknown };

interface RunSendLegsArgs {
    /** The account the send withdraws from. */
    from: Exclude<PortfolioAccount, 'tokens'>;
    /** The account's transfer legs; `withdrawToEoa` runs as quiet leg A. */
    legs: Pick<TransferAccountLegs, 'withdrawToEoa'>;
    /** Leg A: the USD amount out of the account, delivered as `destination`. */
    withdraw: { amount: string; destination: TransferTokenRef };
    /** How leg B sizes itself from what leg A delivered to the EOA. */
    sizing: {
        walletAddress: string;
        tokenAddress: string;
        chainId: number;
        decimals: number;
        /** Authoritative expected delivery in token units; without one, the whole delivered delta is sent. */
        expectedAmount?: string;
        /** Balance reader for the delivered token; the default is the EVM ERC-20 read. */
        readBalance?: (args: TokenBalanceArgs) => Promise<bigint>;
    };
    /** Leg B: the on-chain EOA → recipient transfer; resolves to its transaction hash. */
    transferOnChain: (amount: string) => Promise<string>;
}

/**
 * Runs a Send out of the Predictions/Perps account to an arbitrary recipient as the transfer
 * executor's composite, on the send side: withdraw-to-EOA (leg A, quiet) then on-chain transfer
 * to the recipient (leg B). The backend's withdraw endpoints only deliver to the user's own
 * wallet, so the two legs together are the whole send. Pure orchestration: no React, no toasts;
 * it never rejects.
 */
export async function runSendLegs({
    from,
    legs,
    withdraw,
    sizing,
    transferOnChain,
}: RunSendLegsArgs): Promise<SendRunOutcome> {
    const readBalance = sizing.readBalance ?? readTokenBalance;
    // The baseline is read before leg A: once the withdraw settles its funds have usually already
    // landed, so a later read would count them as pre-existing and leave nothing to send.
    let baseline: bigint | undefined;
    try {
        baseline = await readBalance(sizing);
    } catch (error) {
        // An uncapped leg B is sized by the delta from this read alone: without it the whole
        // balance would count as delivered and leg B would spend funds the EOA already held.
        if (sizing.expectedAmount === undefined) return { kind: 'failed', error };
    }

    let legA: LegResult;
    try {
        if (!legs.withdrawToEoa) throw new Error(`The ${from} account cannot withdraw`);
        legA = await legs.withdrawToEoa({ ...withdraw, role: 'composite-a' });
    } catch (error) {
        return { kind: 'failed', error };
    }
    if (legA.status !== 'success') return { kind: 'stopped-after-withdraw', leg: legA };

    let sentAmount: string;
    try {
        sentAmount = await clampAmountToDelivered({
            walletAddress: sizing.walletAddress,
            tokenAddress: sizing.tokenAddress,
            chainId: sizing.chainId,
            decimals: sizing.decimals,
            // Without an authoritative expected amount there is nothing to cap at: spend
            // the whole delivered delta.
            amount: sizing.expectedAmount ?? '0',
            ...(baseline === undefined ? {} : { baseline }),
            ...(sizing.expectedAmount === undefined ? { uncapped: true } : {}),
            ...(sizing.readBalance === undefined ? {} : { readBalance: sizing.readBalance }),
        });
    } catch (error) {
        return { kind: 'transfer-failed-after-withdraw', error };
    }

    try {
        return { kind: 'done', hash: await transferOnChain(sentAmount), amount: sentAmount };
    } catch (error) {
        return { kind: 'transfer-failed-after-withdraw', error };
    }
}
