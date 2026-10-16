import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { createPerpsClient } from '@dimensiondev/perps-core';
import { formatPerpsDecimal } from '@dimensiondev/perps-core/utils';
import { usePerpsComputedAccountValue } from '@dimensiondev/perps-react';
import { classNames } from '@dimensiondev/utils/classNames';
import { normalizeDecimalInput } from '@dimensiondev/utils/normalizeDecimalInput';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import BigNumber from 'bignumber.js';
import { useMemo, useState } from 'react';
import { useConnectors, useWalletClient } from 'wagmi';

import UsdcIcon from '#/assets/perps-withdraw/usdc.svg';
import { Button } from '#/components/Button.js';
import { ChainIcon } from '#/components/ChainIcon.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '#/components/ui/drawer.js';
import { ARBITRUM_CHAIN_ID, arbUsdcTokenFallback, HYPERLIQUID_CHAIN_ID } from '#/constants/hyperliquid.js';
import { closeFireflyWallet } from '#/helpers/closeFireflyWallet.js';
import { enqueueErrorMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { invalidatePerpsQueries } from '#/helpers/invalidatePerpsQueries.js';
import { publishPerpsMutation } from '#/helpers/perpsMutation.js';
import { capturePerpsWalletEventAndWait } from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';
import { useEmbeddedEvmWalletContext } from '#/hooks/useCachedWalletAddresses.js';
import { useIsPerpsBlocked } from '#/hooks/useGeoblock.js';

export const Route = createFileRoute('/perps/withdraw')({
    component: PerpsWithdrawPage,
});

const MINIMUM_WITHDRAWAL = '1.5';
const EXECUTION_FEE = '1';
const PERCENTAGES = [25, 50, 75] as const;

function formatInputAmount(value: string) {
    if (!value) return '';
    const [integer = '0', fraction] = value.split('.');
    const formattedInteger = new BigNumber(integer || '0').toFormat(0);
    return fraction === undefined ? formattedInteger : `${formattedInteger}.${fraction}`;
}

function formatAvailable(value?: string) {
    return formatPerpsDecimal(value, { decimalPlaces: 2, minimumDecimalPlaces: 2 });
}

function formatReceiveAmount(value: string) {
    const amount = new BigNumber(value || '0');
    if (!amount.isFinite() || !amount.isPositive()) return '0';
    // Hyperliquid deducts the fixed execution fee from the withdrawn amount, so the
    // destination wallet receives the requested amount minus the fee (never below 0).
    return formatPerpsDecimal(BigNumber.maximum(amount.minus(EXECUTION_FEE), 0), { decimalPlaces: 6 });
}

const publishResult = (status: 'success' | 'failed' | 'cancelled') => publishPerpsMutation('withdraw', status);

function PerpsWithdrawPage() {
    const [amount, setAmount] = useState('');
    const [showServiceFee, setShowServiceFee] = useState(false);
    const connectors = useConnectors();
    const queryClient = useQueryClient();
    const { address, isLoading: isWalletLoading } = useEmbeddedEvmWalletContext();
    const { data: walletClient } = useWalletClient({
        connector: connectors.find((item) => item.id === PRIVY_CONNECTOR_ID),
    });
    const { withdrawable, isQueryPending: isAccountLoading } = usePerpsComputedAccountValue(address ?? undefined);
    const { isBlocked, isLoading: isGeoblockLoading } = useIsPerpsBlocked();
    const validation = useMemo(() => {
        const value = BigNumber(amount || '0');
        if (!value.isPositive()) return 'amount-required';
        if (value.isLessThan(MINIMUM_WITHDRAWAL)) return 'below-minimum';
        if (value.isGreaterThan(withdrawable || '0')) return 'insufficient-balance';
        return null;
    }, [amount, withdrawable]);

    const mutation = useMutation({
        mutationFn: () =>
            withSkipPinCodeCheck(async () => {
                if (!walletClient || !address) throw new Error('Wallet is unavailable.');
                if (isBlocked) throw new Error('Perpetuals are unavailable in this region.');
                if (validation) throw new Error(validation);
                const client = createPerpsClient();
                try {
                    await client.createExchangeClient(walletClient).withdraw3({ destination: address, amount });
                } finally {
                    await client.close();
                }
            }),
        async onSuccess() {
            await invalidatePerpsQueries(queryClient);
            await publishResult('success');
            const didCloseWallet = await closeFireflyWallet();
            if (!didCloseWallet) enqueueSuccessMessage(<Trans>Withdrawal submitted.</Trans>);
        },
        onError(error) {
            publishResult('failed');
            enqueueErrorMessage(<Trans>Withdrawal failed.</Trans>, {
                description: error instanceof Error ? error.message : undefined,
            });
        },
    });

    const buttonLabel =
        validation === 'below-minimum' ? (
            <Trans>Minimum {MINIMUM_WITHDRAWAL} USDC</Trans>
        ) : validation === 'insufficient-balance' ? (
            <Trans>Insufficient Balance</Trans>
        ) : (
            <Trans>Withdraw</Trans>
        );
    const isLoading = isWalletLoading || isAccountLoading || isGeoblockLoading;
    const hasAmount = new BigNumber(amount || '0').isPositive();
    const isInsufficient = validation === 'insufficient-balance';
    const formattedAmount = formatInputAmount(amount);
    const handleAmountChange = (value: string) => {
        setAmount(normalizeDecimalInput(value.replaceAll(/[$,]/g, ''), { maxDecimals: 6 }));
    };

    const selectPercentage = (percentage: number) => {
        const available = new BigNumber(withdrawable || '0');
        if (!available.isFinite() || available.isNegative()) return;
        setAmount(available.multipliedBy(percentage).dividedBy(100).decimalPlaces(6, BigNumber.ROUND_DOWN).toFixed());
    };
    const handleSubmit = async () => {
        if (isLoading || validation || mutation.isPending || isBlocked || !address) return;

        try {
            await capturePerpsWalletEventAndWait(WalletTelemetryEventId.PERPS_WITHDRAW_FUNDS_CLICK, {
                chain_id: String(HYPERLIQUID_CHAIN_ID),
                target_chain_id: String(ARBITRUM_CHAIN_ID),
                firefly_wallet_address: address,
                firefly_wallet_type: 'evm',
                token_type: 'erc20_token',
                token_address: arbUsdcTokenFallback.address,
                token_symbol: arbUsdcTokenFallback.symbol,
                token_name: arbUsdcTokenFallback.name,
                token_amount: Number(amount),
                amount_usd: Number(amount),
            });
        } finally {
            mutation.mutate();
        }
    };

    return (
        <div className="flex min-h-0 w-full flex-1 flex-col items-center overflow-hidden bg-pageBg px-4 text-lightTextMain dark:bg-neutral-950 dark:text-neutral-50">
            <NavigationBar className="shrink-0 leading-6" backIcon={<ChevronLeftIcon className="size-6" />}>
                <Trans>Withdraw</Trans>
            </NavigationBar>

            <form
                className="flex min-h-0 w-full flex-1 flex-col justify-between"
                onSubmit={(event) => {
                    event.preventDefault();
                    void handleSubmit();
                }}
            >
                <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
                    <label htmlFor="perps-withdraw-amount" className="sr-only">
                        <Trans>Amount</Trans>
                    </label>
                    <input
                        id="perps-withdraw-amount"
                        inputMode="decimal"
                        value={formattedAmount ? `$${formattedAmount}` : ''}
                        autoComplete="off"
                        autoFocus
                        placeholder="$0"
                        className={classNames(
                            'h-10 w-full appearance-none border-0 bg-transparent p-0 text-center text-[40px] font-bold leading-10 text-lightTextMain shadow-none outline-none ring-0 focus:border-0 focus:outline-none focus:ring-0 dark:text-neutral-50',
                            { 'text-[#ff372b] dark:text-[#ff372b]': isInsufficient },
                        )}
                        onChange={(event) => handleAmountChange(event.target.value)}
                        onBlur={() => {
                            if (amount) {
                                setAmount(new BigNumber(amount).decimalPlaces(6, BigNumber.ROUND_DOWN).toFixed());
                            }
                        }}
                    />
                    <p className="mt-2 text-xs font-medium leading-3 text-[#767676]">
                        {isAccountLoading ? '--' : formatAvailable(withdrawable)} <Trans>available</Trans>
                    </p>
                </div>

                <div className="flex w-full shrink-0 flex-col gap-4 pb-4">
                    <div className="flex h-[60px] items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="relative size-9 shrink-0">
                                <UsdcIcon className="size-9" />
                                <ChainIcon
                                    chainId={ARBITRUM_CHAIN_ID}
                                    size={16}
                                    className="absolute -bottom-px right-[-3px] border border-white dark:border-neutral-950"
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <div className="text-sm font-semibold leading-[14px]">
                                    <Trans>Receive</Trans>
                                </div>
                                <span className="text-xs font-medium leading-3 text-[#767676]">
                                    <Trans>in your Firefly wallet</Trans>
                                </span>
                            </div>
                        </div>
                        <strong className="text-sm font-semibold leading-[14px]">
                            {formatReceiveAmount(amount)} USDC
                        </strong>
                    </div>

                    <div className="flex items-center justify-between gap-4">
                        {PERCENTAGES.map((percentage) => (
                            <button
                                key={percentage}
                                type="button"
                                className="h-8 flex-1 rounded-full bg-primaryBottom text-base font-semibold leading-8 duration-75 active:scale-95 active:bg-main/10 dark:bg-lightBg"
                                onClick={() => selectPercentage(percentage)}
                            >
                                {percentage}%
                            </button>
                        ))}
                        <button
                            type="button"
                            className="h-8 flex-1 rounded-full bg-primaryBottom text-base font-semibold leading-8 duration-75 active:scale-95 active:bg-main/10 dark:bg-lightBg"
                            onClick={() =>
                                setAmount(
                                    new BigNumber(withdrawable || '0').decimalPlaces(6, BigNumber.ROUND_DOWN).toFixed(),
                                )
                            }
                        >
                            <Trans>Max</Trans>
                        </button>
                    </div>

                    {isBlocked ? (
                        <p
                            role="alert"
                            className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/30 dark:text-red-400"
                        >
                            <Trans>This feature is currently unavailable in your region.</Trans>
                        </p>
                    ) : null}

                    <div className="flex flex-col gap-4">
                        <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            disabled={isLoading || Boolean(validation) || mutation.isPending || isBlocked}
                            loading={mutation.isPending}
                            className="h-12 w-full rounded-full"
                        >
                            {buttonLabel}
                        </Button>
                        <button
                            type="button"
                            className="mx-auto flex items-center gap-1 text-xs font-medium leading-3 text-[#767676]"
                            onClick={() => setShowServiceFee(true)}
                        >
                            <span>
                                <Trans>Withdrawal fee:</Trans>${hasAmount ? EXECUTION_FEE : '0'}
                            </span>
                            <AlertCircleIcon className="size-3.5 text-second" />
                        </button>
                    </div>
                </div>
            </form>

            <Drawer open={showServiceFee} onOpenChange={setShowServiceFee}>
                <DrawerContent
                    className="mx-auto max-w-[800px] rounded-t-2xl"
                    bodyClassName="gap-6 overflow-visible px-6 pb-6 pt-6"
                >
                    <DrawerTitle className="flex flex-none items-center gap-2 self-stretch text-left text-xl font-semibold leading-6 text-main first:mr-0">
                        <InfoCircleIcon className="size-6" />
                        <Trans>Withdrawal fee</Trans>
                    </DrawerTitle>
                    <DrawerDescription className="text-base font-medium leading-5 text-lightTextMain dark:text-neutral-50">
                        <Trans>
                            Hyperliquid charges a fixed {EXECUTION_FEE} USDC withdrawal fee to cover Arbitrum gas costs.
                        </Trans>
                    </DrawerDescription>
                    <button
                        type="button"
                        className="h-12 w-full rounded-full bg-lightTextMain text-base font-bold leading-6 text-white dark:bg-neutral-50 dark:text-neutral-950"
                        onClick={() => setShowServiceFee(false)}
                    >
                        <Trans>Done</Trans>
                    </button>
                </DrawerContent>
            </Drawer>
        </div>
    );
}
