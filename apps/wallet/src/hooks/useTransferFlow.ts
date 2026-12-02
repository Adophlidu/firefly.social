import { useNavigate } from '@tanstack/react-router';
import { useCallback, useMemo, useState } from 'react';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { resolveTransferPair } from '#/components/FireflyWallet/accountActions.js';
import {
    getDirectTransferLeg,
    getTransferAccountDescriptor,
    resolveTransferAmountMode,
} from '#/helpers/transfer/accounts/registry.js';
import { resolveTransferMinUsd } from '#/helpers/transfer/minAmounts.js';
import { isEnabledTransferAccount, isValidTransferPair, type TransferPair } from '#/helpers/transfer/routeMatrix.js';
import { resolveTransferValidation, type TransferValidation } from '#/helpers/transfer/validation.js';
import { usePolymarketProxyAddress } from '#/hooks/transfer/accounts/usePredictionsTransferAccount.js';
import { useTransferAccountViews } from '#/hooks/transfer/useTransferAccounts.js';
import { useTransferExecution } from '#/hooks/transfer/useTransferExecution.js';
import { useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';

export interface TransferSearch {
    from?: PortfolioAccount;
    to?: PortfolioAccount;
    /** Set on return from /swap/select-token. */
    address?: string;
    chainId?: number;
}

function noop() {}

/**
 * State and execution of the unified Transfer page (FW-8185): the From/To pair
 * (search-param addressable with the wallets-home default), the amount and its
 * validation. Everything per account (the From token, balance, fee and route
 * availability) comes from the account adapters (`hooks/transfer/accounts`).
 */
export function useTransferFlow(search: TransferSearch) {
    const navigate = useNavigate();
    const perpsEnabled = getTransferAccountDescriptor('perps').isEnabled();
    const { perAccount } = useTotalPortfolioValue();

    const [amount, setAmount] = useState('');

    const pair = useMemo<TransferPair>(() => {
        // To starts unchosen (Figma 2290:3870); only callers that know their
        // destination navigate with the full pair. Changing From resets To the
        // same way. A disabled account (Perps with its flag off) in the URL counts as missing.
        const from = isEnabledTransferAccount(search.from)
            ? search.from
            : resolveTransferPair(perAccount, perpsEnabled).from;
        if (search.to && isValidTransferPair(from, search.to)) return { from, to: search.to };
        return { from, to: null };
    }, [perAccount, perpsEnabled, search.from, search.to]);
    const { from, to } = pair;

    const setFrom = useCallback(
        (account: PortfolioAccount) => {
            if (account === from) return;
            setAmount('');
            navigate({ to: '/transfer', search: { from: account }, replace: true });
        },
        [from, navigate],
    );
    const swapDirection = useCallback(() => {
        if (to === null) return;
        navigate({ to: '/transfer', search: { from: to, to: from }, replace: true });
    }, [from, to, navigate]);

    // ---------------------------------------------------------------- accounts
    const proxyAddress = usePolymarketProxyAddress(pair);
    const picked = useMemo(
        () => ({ address: search.address, chainId: search.chainId }),
        [search.address, search.chainId],
    );
    const accounts = useTransferAccountViews({ pair, picked, amount, proxyAddress });
    const view = accounts[from];
    const fromToken = view.token;

    // Switching only the destination must not re-pick the From token (FW-8230):
    // the carried address/chainId pin the resolution the new pair's default
    // query (remembered atom + preferred chain) would otherwise restart.
    const tokenSearch = view.tokenSearch;
    const setTo = useCallback(
        (account: PortfolioAccount) =>
            navigate({ to: '/transfer', search: { from, to: account, ...tokenSearch }, replace: true }),
        [from, navigate, tokenSearch],
    );

    // The From view's fee is leg A's fee in a composite, which the delivered amount must cover. A fee
    // the account takes out of the amount before sending raises the floor on the amount by itself.
    const sendFeeUsd = view.sendFeeUsd ?? 0;
    const minUsd = resolveTransferMinUsd(pair, typeof view.fee === 'object' ? view.fee.usd : 0) + sendFeeUsd;

    const routeUnavailable = view.routeUnavailable || (to !== null && accounts[to].routeUnavailable);

    // Token-amount input mode (FW-8185): the tokens account types token units
    // next to the token symbol; the other accounts stay USD. Validation, fees
    // and telemetry keep reasoning in USD via `amountUsd`; a missing price
    // sizes to 0 so the minimum check blocks the submit instead of firing a
    // blind transfer. Execution receives the raw input (token units).
    const isTokenAmountMode = resolveTransferAmountMode(from, to) === 'token' && Boolean(fromToken?.swapToken);
    const amountUsd = Number.isFinite(Number(amount))
        ? Number(amount) * (isTokenAmountMode ? (fromToken?.swapToken?.price ?? 0) : 1)
        : 0;

    const receive = view.sourceReceive;
    // A direct leg's floor is on what leaves the source (the backend checks the amount sent), so
    // what it delivers is shown but not held against it.
    const isDirect = Boolean(getDirectTransferLeg(from, to));
    const validation: TransferValidation = resolveTransferValidation({
        hasDestination: to !== null,
        amount: String(amountUsd),
        // The floor above is on the amount when the account takes a fee out of it.
        receivedAmount: receive && receive !== 'loading' && !isDirect && !sendFeeUsd ? receive.amount : undefined,
        minUsd,
        availableUsd: view.availableUsd,
        reserveUsd: view.reserveUsd,
        // Token units for a token-unit input: Max is sized in them, and the USD figures above are
        // float products that can disagree with it by a rounding error.
        ...(isTokenAmountMode && fromToken?.swapToken
            ? {
                  spend: {
                      amount,
                      available: fromToken.swapToken.balance ?? 0,
                      reserve: view.reserveTokenAmount ?? 0,
                  },
              }
            : {}),
        routeUnavailable,
    });

    // ---------------------------------------------------------------- execution
    const { execute, isPending } = useTransferExecution({
        pair,
        amount,
        fromToken: fromToken?.swapToken ?? null,
        polymarketTarget: fromToken?.polymarketTarget ?? null,
        proxyAddress,
    });

    return {
        pair,
        from,
        to,
        setFrom,
        setTo,
        swapDirection,
        amount,
        setAmount,
        /** USD value of the typed amount; the validation/telemetry basis. */
        amountUsd,
        isTokenAmountMode,
        minUsd,
        fromToken,
        isFromTokenLoading: view.isTokenLoading,
        pickFromToken: view.pickToken ?? noop,
        /** Whether the From account lets the user choose its token. */
        canPickFromToken: Boolean(view.pickToken),
        availableUsd: view.availableUsd,
        /** USD the From account pays on top of the amount; Max keeps it back. */
        reserveUsd: view.reserveUsd,
        /** The same reserve in the From token's units, when the amount is typed in them. */
        reserveTokenAmount: view.reserveTokenAmount ?? '0',
        /** The From balance or its reserve is still loading: Max has nothing sound to size from yet. */
        isAvailableLoading: view.isAvailableLoading,
        validation,
        fee: view.fee,
        /** What the To account receives; `undefined` when the page shows `receiveUsd`. */
        receive,
        /** USD value of what arrives when there is no `receive`: the amount less what the account takes out of it. */
        receiveUsd: Math.max(amountUsd - sendFeeUsd, 0),
        execute,
        perpsEnabled,
        // Block submits while the From balance or the delivered amount is still resolving, so a
        // stale zero/absent availability or an unchecked minimum can't pass validation.
        isPending: isPending || view.isTokenLoading || view.isAvailableLoading || receive === 'loading',
    };
}
