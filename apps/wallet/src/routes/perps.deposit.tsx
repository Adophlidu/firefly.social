import { SwapFromPage } from '@dimensiondev/enums';
import { useDecimalInput } from '@dimensiondev/hooks/useDecimalInput';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { isSolanaChain } from '@dimensiondev/web3/chains';
import { isLessThan } from '@dimensiondev/web3/numbers';
import { isNativeTokenAddress } from '@dimensiondev/web3/utils';
import { Trans } from '@lingui/react/macro';
import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import InfoIcon from '#/assets/perps-withdraw/info.svg';
import ServiceInfoIcon from '#/assets/perps-withdraw/service-info.svg';
import { BetLoadFailed } from '#/components/Bet/BetLoadFailed.js';
import { DepositAmountField } from '#/components/Deposit/DepositAmountField.js';
import { DepositFormFooter } from '#/components/Deposit/DepositFormFooter.js';
import { DepositPayTokenRow } from '#/components/Deposit/DepositPayTokenRow.js';
import { DepositReceiveRow } from '#/components/Deposit/DepositReceiveRow.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { PerpsAccountModeGuard } from '#/components/Perps/PerpsAccountModeGuard.js';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '#/components/ui/drawer.js';
import {
    ARBITRUM_CHAIN_ID,
    arbUsdcTokenFallback,
    HYPERLIQUID_CHAIN_ID,
    isArbitrumUsdcToken,
    MIN_HYPERLIQUID_DEPOSIT_USDC,
} from '#/constants/hyperliquid.js';
import { getPerpsDepositQuickAmount, getPerpsDepositQuickInputValue } from '#/helpers/getPerpsDepositQuickAmount.js';
import { capturePerpsWalletEventAndWait } from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useCheckGasForDeposit } from '#/hooks/bet/useCheckGasForDeposit.js';
import { DepositAmountInputType } from '#/hooks/deposit/depositAmountInputType.js';
import { useDepositAmountConversion } from '#/hooks/deposit/useDepositAmountConversion.js';
import { useCheckGasForPerpsArbUsdcDeposit } from '#/hooks/perps/useCheckGasForPerpsArbUsdcDeposit.js';
import { useDepositToHyperliquid } from '#/hooks/perps/useDepositToHyperliquid.js';
import { usePerpsDepositToken } from '#/hooks/perps/usePerpsDepositToken.js';
import { useGoToSelectToken } from '#/hooks/swap/useGoToSelectToken.js';
import { useNativeTokenGasReserve } from '#/hooks/swap/useNativeTokenGasReserve.js';
import { useSwapQuoteCore } from '#/hooks/swap/useSwapQuoteCore.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';

export const Route = createFileRoute('/perps/deposit')({
    component: PerpsDepositPage,
    pendingComponent: LoadingPanel,
    errorComponent: ({ reset }) => <BetLoadFailed reset={reset} />,
});

const TOAST_ID = 'perps-hyperliquid-deposit';

function PerpsDepositPage() {
    return (
        <PerpsAccountModeGuard allowAccessWithoutUnified>
            <div className="flex min-h-0 w-full flex-1 flex-col">
                <NavigationBar>
                    <Trans>Fund via Firefly Wallet</Trans>
                </NavigationBar>
                <PerpsDepositClient />
            </div>
        </PerpsAccountModeGuard>
    );
}

function PerpsDepositClient() {
    const isSubmittingRef = useRef(false);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [value, setValue] = useState('');
    const [inputType, setInputType] = useState(DepositAmountInputType.Usd);
    const [showDepositEstimate, setShowDepositEstimate] = useState(false);

    const {
        token: depositToken,
        isLoading: isDepositTokenLoading,
        isBalanceLoading,
        isDefaultTokenLoading,
        receiveToken,
    } = usePerpsDepositToken();

    const maxDecimals = inputType === DepositAmountInputType.Amount && depositToken ? depositToken.decimals : 2;
    const { inputProps } = useDecimalInput({ value, onValueChange: setValue, maxDecimals });
    const {
        evmAddress,
        solanaAddress,
        isLoading: isEmbeddedWalletLoading,
        isPrivyReady,
    } = useEmbeddedWalletAddresses();

    const isSameToken = depositToken ? isArbitrumUsdcToken(depositToken.chainId, depositToken.address) : false;
    const isDepositTokenNative = depositToken ? isNativeTokenAddress(depositToken.address) : false;
    const { gasReserve, isLoading: isGasReserveLoading } = useNativeTokenGasReserve(
        depositToken,
        depositToken?.chainId ?? null,
    );
    const { amount, usdValue } = useDepositAmountConversion({
        value,
        inputType,
        depositToken,
        isSameAsReceiveToken: isSameToken,
        useMarketPriceForSameToken: true,
    });

    const embeddedAddress = !depositToken ? null : isSolanaChain(depositToken.chainId) ? solanaAddress : evmAddress;
    const { quote, isLoading: isQuoteLoading } = useSwapQuoteCore({
        fromToken: depositToken,
        toToken: receiveToken,
        fromAmount: amount,
        slippage: 'auto',
        fromChainId: depositToken?.chainId ?? null,
        toChainId: HYPERLIQUID_CHAIN_ID,
        walletAddress: embeddedAddress,
        recipientAddress: evmAddress,
        enabled: !!depositToken && !!embeddedAddress && !isSameToken,
    });

    const { isInsufficientGas: isSwapGasInsufficient, isLoading: isSwapGasLoading } = useCheckGasForDeposit({
        depositToken,
        amount,
        quote: isSameToken ? null : quote,
    });
    const { isInsufficientGas: isTransferGasInsufficient, isLoading: isTransferGasLoading } =
        useCheckGasForPerpsArbUsdcDeposit({
            amount,
            walletAddress: evmAddress,
            enabled: isSameToken,
        });

    const isInsufficientGas = isSameToken ? isTransferGasInsufficient : isSwapGasInsufficient;
    const isGasLoading = isSameToken ? isTransferGasLoading : isSwapGasLoading;

    const isInsufficientBalance = depositToken ? isLessThan(depositToken.balance ?? '0', amount) : false;
    const receivedUsdc = isSameToken ? usdValue : (quote?.toAmount ?? '0');
    const isLessThanMinimum = isLessThan(receivedUsdc, String(MIN_HYPERLIQUID_DEPOSIT_USDC));
    const disabled =
        !value ||
        isInsufficientBalance ||
        isLessThanMinimum ||
        isInsufficientGas ||
        isGasLoading ||
        isQuoteLoading ||
        !depositToken ||
        isDepositTokenLoading ||
        isBalanceLoading;

    const buttonLabel = useMemo(() => {
        if (isInsufficientBalance) {
            return <Trans>Insufficient Balance</Trans>;
        }
        if (isInsufficientGas) {
            return <Trans>Insufficient Gas</Trans>;
        }
        if (isLessThanMinimum && value) {
            return <Trans>Minimum ${MIN_HYPERLIQUID_DEPOSIT_USDC} required</Trans>;
        }
        return <Trans>Add Funds</Trans>;
    }, [isLessThanMinimum, isInsufficientGas, isInsufficientBalance, value]);

    const { mutateAsync, isPending } = useDepositToHyperliquid({
        depositToken: depositToken ?? undefined,
        amount,
        toastId: TOAST_ID,
        onSettled: () => {
            isSubmittingRef.current = false;
        },
    });

    const goToSelectToken = useGoToSelectToken({
        side: 'pay',
        from: SwapFromPage.PerpsDeposit,
    });

    useEffect(() => {
        inputRef.current?.focus();
        return () => {
            toast.dismiss(TOAST_ID);
        };
    }, []);

    if (isEmbeddedWalletLoading || !evmAddress || !isPrivyReady || isDefaultTokenLoading) {
        return <LoadingPanel />;
    }

    const receivedUsdText = formatTokenUSD(receivedUsdc, { minDisplay: 0.01 });
    const amountToggleText = inputType === DepositAmountInputType.Amount ? formatTokenUSD(usdValue) : amount;
    const isReceiveAmountLoading = isSameToken ? false : isQuoteLoading;
    const routeFromSymbol = isSameToken ? 'Arbitrum USDC' : depositToken?.symbol;
    const handleSubmit = async () => {
        if (isSubmittingRef.current || isPending || !depositToken || !embeddedAddress) return;

        isSubmittingRef.current = true;

        try {
            await capturePerpsWalletEventAndWait(WalletTelemetryEventId.PERPS_ADD_FUNDS_CLICK, {
                chain_id: String(depositToken.chainId),
                target_chain_id: String(HYPERLIQUID_CHAIN_ID),
                firefly_wallet_address: embeddedAddress,
                firefly_wallet_type: isSolanaChain(depositToken.chainId) ? 'sol' : 'evm',
                token_type: isDepositTokenNative
                    ? 'native_token'
                    : isSolanaChain(depositToken.chainId)
                      ? 'spl_token'
                      : 'erc20_token',
                token_address: isDepositTokenNative ? undefined : depositToken.address,
                token_symbol: depositToken.symbol,
                token_name: depositToken.name,
                token_amount: Number(amount),
                amount_usd: Number(usdValue),
            });
        } finally {
            void mutateAsync();
        }
    };

    return (
        <div className="flex min-h-0 w-full flex-1 flex-col items-center px-4">
            <DepositPayTokenRow
                token={depositToken}
                isLoading={isDepositTokenLoading}
                isBalanceLoading={isBalanceLoading}
                onSelect={goToSelectToken}
            />
            <DepositAmountField
                id="perps-deposit-amount"
                inputRef={inputRef}
                inputProps={inputProps}
                inputType={inputType}
                placeholder={inputType === DepositAmountInputType.Amount ? '0' : '$0'}
                isInsufficientBalance={isInsufficientBalance}
                showUsdPrefix
                toggle={
                    depositToken && !isSameToken
                        ? {
                              payToken: { logoUrl: depositToken.logoUrl },
                              receiveToken: { logoUrl: arbUsdcTokenFallback.logoURI },
                              secondaryText: amountToggleText,
                              onToggle: () => {
                                  setValue(
                                      removeTrailingZeros(
                                          inputType === DepositAmountInputType.Amount ? usdValue : amount,
                                      ),
                                  );
                                  setInputType((prev) =>
                                      prev === DepositAmountInputType.Amount
                                          ? DepositAmountInputType.Usd
                                          : DepositAmountInputType.Amount,
                                  );
                              },
                          }
                        : null
                }
            />
            <DepositFormFooter
                receiveRow={
                    <DepositReceiveRow
                        chainId={ARBITRUM_CHAIN_ID}
                        icon={arbUsdcTokenFallback.logoURI}
                        symbol={arbUsdcTokenFallback.symbol}
                        name={arbUsdcTokenFallback.name}
                        disableBadge
                        iconClassName="translate-y-px"
                        contentClassName="ml-3"
                        title={
                            <button
                                type="button"
                                className="inline-flex items-center gap-1 border-b border-dashed border-second text-sm font-semibold"
                                onClick={() => setShowDepositEstimate(true)}
                            >
                                <Trans>Estimated received</Trans>
                                <InfoIcon className="size-3.5 text-second" />
                            </button>
                        }
                        subtitle={<Trans>into your perps account</Trans>}
                        amountText={receivedUsdText}
                        isAmountLoading={isReceiveAmountLoading}
                    />
                }
                onQuickAmountPick={(rate) => {
                    if (!depositToken?.balance) return;
                    if (rate === 1 && isDepositTokenNative && isGasReserveLoading) return;
                    const newAmount = getPerpsDepositQuickAmount(
                        depositToken.balance,
                        rate,
                        depositToken.decimals,
                        gasReserve,
                    );
                    setValue(
                        getPerpsDepositQuickInputValue(
                            newAmount,
                            inputType === DepositAmountInputType.Usd,
                            depositToken.price,
                        ),
                    );
                }}
                buttonLabel={buttonLabel}
                disabled={disabled}
                loading={isPending}
                onSubmit={() => void handleSubmit()}
            />
            <Drawer open={showDepositEstimate} onOpenChange={setShowDepositEstimate}>
                <DrawerContent
                    className="mx-auto max-w-[800px] rounded-t-2xl"
                    bodyClassName="gap-6 overflow-visible px-6 pb-6 pt-6"
                >
                    <DrawerTitle className="flex flex-none items-center gap-2 self-stretch text-left text-xl font-semibold leading-6 text-main first:mr-0">
                        <ServiceInfoIcon className="size-6" />
                        <Trans>Estimated received</Trans>
                    </DrawerTitle>
                    <DrawerDescription className="space-y-3 text-base font-medium leading-5 text-lightTextMain dark:text-neutral-50">
                        <span className="block text-main">
                            {routeFromSymbol} → {isSameToken ? null : `${arbUsdcTokenFallback.symbol} → `}Hyperliquid
                        </span>
                        <span className="block">
                            {isSameToken ? (
                                <Trans>
                                    Your USDC will be deposited directly from Arbitrum into your Hyperliquid account.
                                </Trans>
                            ) : (
                                <Trans>
                                    This deposit may be swapped or bridged to USDC before it reaches Hyperliquid. The
                                    final amount received may update with the latest route and fees.
                                </Trans>
                            )}
                        </span>
                    </DrawerDescription>
                    <button
                        type="button"
                        className="h-12 w-full rounded-full bg-lightTextMain text-base font-bold leading-6 text-white dark:bg-neutral-50 dark:text-neutral-950"
                        onClick={() => setShowDepositEstimate(false)}
                    >
                        <Trans>Done</Trans>
                    </button>
                </DrawerContent>
            </Drawer>
        </div>
    );
}
