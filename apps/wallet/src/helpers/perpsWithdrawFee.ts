import { BigNumber } from 'bignumber.js';
import { formatUnits } from 'viem';

import type { PerpsWithdrawQuote } from '#/providers/types/Firefly.js';

/**
 * USDC Hyperliquid charges the sender of a Relay perps withdraw's `sendAsset`, on top of the amount
 * (Relay quotes it as `fees.gas`, fixed at 1 whatever the amount). Sending the whole balance leaves
 * nothing for it, and Hyperliquid rejects the transfer with "Insufficient USDC balance for token
 * transfer gas".
 */
export const PERPS_WITHDRAW_TRANSFER_GAS_USD = 1;

/**
 * The amount a Relay perps withdraw sends when `amount` is what should leave the account: the
 * Transfer and Send pages take the amount the account pays, so the transfer gas comes out of it
 * like every other account's fee. '0' when the amount does not cover the gas.
 */
export function resolvePerpsWithdrawSendAmount(amount: string): string {
    const sent = BigNumber(amount).minus(PERPS_WITHDRAW_TRANSFER_GAS_USD);
    return sent.isFinite() && sent.gt(0) ? sent.toFixed() : '0';
}

/**
 * Total execution fee of a Relay perps-withdraw quote in USD, from the top-level
 * `fees` breakdown (Hyperliquid-origin quotes carry no per-step fees): gas +
 * relayer + app, minus the subsidized part the sponsor pays. Returns null when
 * the quote carries no fee fields yet, so the fee row renders "-" instead of a
 * misleading $0.
 */
export function extractPerpsWithdrawFeeUsd(quote: PerpsWithdrawQuote | null | undefined): number | null {
    const fees = quote?.fees;
    if (!fees) return null;
    let sawFeeField = false;
    let total = 0;
    for (const part of [fees.gas, fees.relayer, fees.app]) {
        if (part?.amountUsd === undefined) continue;
        sawFeeField = true;
        const value = Number(part.amountUsd);
        if (Number.isFinite(value)) total += value;
    }

    if (!sawFeeField) return null;

    const subsidized = Number(fees.subsidized?.amountUsd ?? 0);
    if (Number.isFinite(subsidized)) total -= subsidized;
    return Math.max(total, 0);
}

/**
 * The guaranteed minimum a Relay perps-withdraw quote delivers, in human units of the destination
 * token: `details.currencyOut.minimumAmount` (base units) in `currencyOut.currency.decimals`, else
 * `fallbackDecimals`. Null when the quote leaves it out (the field is a raw Relay passthrough).
 */
export function extractPerpsWithdrawMinReceive(
    quote: PerpsWithdrawQuote | null | undefined,
    fallbackDecimals: number,
): string | null {
    const currencyOut = quote?.details?.currencyOut;
    const units = currencyOut?.minimumAmount ?? currencyOut?.amount;
    if (typeof units !== 'string' || !/^\d+$/.test(units)) return null;
    return formatUnits(BigInt(units), currencyOut?.currency?.decimals ?? fallbackDecimals);
}

/**
 * What a Relay perps-withdraw quote delivers, in decimal units of the token it names: the minimum
 * after slippage when the quote has one, otherwise its estimate. Null when the quote names no token
 * or no positive amount, so the page shows no estimate instead of a wrong one.
 */
export function extractPerpsWithdrawReceive(
    quote: PerpsWithdrawQuote | null | undefined,
): { amount: string; symbol: string } | null {
    const out = quote?.details?.currencyOut;
    const symbol = out?.currency?.symbol;
    if (!out || !symbol) return null;
    const decimals = out.currency?.decimals;
    const amount =
        out.minimumAmount && /^\d+$/.test(out.minimumAmount) && Number.isInteger(decimals)
            ? formatUnits(BigInt(out.minimumAmount), decimals as number)
            : out.amountFormatted;
    if (!amount || !(Number(amount) > 0)) return null;
    return { amount, symbol };
}
