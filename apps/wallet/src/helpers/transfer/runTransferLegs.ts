import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { getDirectTransferLeg, getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';
import type { LegResult, TransferAccountLegs } from '#/helpers/transfer/accounts/types.js';

export type RunOutcome =
    /** The only leg, or leg B of a composite, ended. */
    | { kind: 'done'; leg: LegResult }
    /** The only leg failed; the account has already told the user why. */
    | { kind: 'failed'; error: unknown }
    /** A composite could not read the destination's baseline: nothing was sent, and nobody has told the user yet. */
    | { kind: 'not-started'; error: unknown }
    /** Leg A did not succeed outright (delayed or pending): its funds are on their way to the Tokens account. */
    | { kind: 'stopped-after-a'; leg: LegResult }
    /** Leg A failed: no money moved, and the account has already told the user why. */
    | { kind: 'a-failed'; error: unknown }
    /** Leg B failed after leg A delivered: the funds sit in the Tokens account. */
    | { kind: 'b-failed'; error: unknown };

interface RunTransferLegsArgs {
    fromId: PortfolioAccount;
    toId: PortfolioAccount;
    from: TransferAccountLegs;
    to: TransferAccountLegs;
    amount: string;
    /** Runs between a composite's legs, once leg A delivered. */
    onLegADelivered?: () => void;
}

function missingPrimitive(account: PortfolioAccount, primitive: string) {
    return new Error(`The ${account} account cannot ${primitive}`);
}

/**
 * Runs one Transfer: a direct leg moves the funds in one hop; otherwise through the hub: Tokens → X
 * deposits, X → Tokens withdraws, and X → Y withdraws to the EOA (in Y's funding token) then deposits
 * from it.
 * Pure orchestration: no React, no toasts; it never rejects.
 */
export async function runTransferLegs({
    fromId,
    toId,
    from,
    to,
    amount,
    onLegADelivered,
}: RunTransferLegsArgs): Promise<RunOutcome> {
    if (getDirectTransferLeg(fromId, toId)) {
        try {
            if (!from.transferDirect) throw missingPrimitive(fromId, `transfer to ${toId}`);
            return { kind: 'done', leg: await from.transferDirect({ amount, to: toId }) };
        } catch (error) {
            return { kind: 'failed', error };
        }
    }
    if (getTransferAccountDescriptor(fromId).isHub) {
        try {
            if (!to.depositFromEoa) throw missingPrimitive(toId, 'deposit');
            return { kind: 'done', leg: await to.depositFromEoa({ amount }) };
        } catch (error) {
            return { kind: 'failed', error };
        }
    }
    if (getTransferAccountDescriptor(toId).isHub) {
        try {
            if (!from.withdrawToEoa) throw missingPrimitive(fromId, 'withdraw');
            return { kind: 'done', leg: await from.withdrawToEoa({ amount }) };
        } catch (error) {
            return { kind: 'failed', error };
        }
    }

    const funding = getTransferAccountDescriptor(toId).eoaFundingToken;
    // Without the baseline leg B would count what the EOA already held as delivered and could spend
    // it, so a failed read stops the transfer here, before any money moves.
    let baseline: bigint | undefined;
    try {
        baseline = await to.readDepositBaseline?.();
    } catch (error) {
        return { kind: 'not-started', error };
    }

    let legA: LegResult;
    try {
        if (!from.withdrawToEoa) throw missingPrimitive(fromId, 'withdraw');
        legA = await from.withdrawToEoa({ amount, destination: funding });
    } catch (error) {
        return { kind: 'a-failed', error };
    }

    if (legA.status !== 'success') return { kind: 'stopped-after-a', leg: legA };

    onLegADelivered?.();

    try {
        if (!to.depositFromEoa) throw missingPrimitive(toId, 'deposit');
        // Given the baseline, leg B deposits what leg A delivered rather than the typed amount (FW-8277).
        return {
            kind: 'done',
            leg: await to.depositFromEoa({ amount, ...(baseline === undefined ? {} : { baseline }) }),
        };
    } catch (error) {
        return { kind: 'b-failed', error };
    }
}
