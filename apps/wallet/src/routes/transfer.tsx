import { useDecimalInput } from '@dimensiondev/hooks/useDecimalInput';
import { QrcodeIcon } from '@dimensiondev/icons/QrcodeIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { createFileRoute, useCanGoBack, useNavigate, useRouter } from '@tanstack/react-router';
import { useState } from 'react';

import { portfolioAccountLabel } from '#/components/AccountSelectorCard.js';
import { CardsAccountGuard } from '#/components/Cards/CardsAccountGuard.js';
import { AccountPickerSheet } from '#/components/FireflyWallet/AccountPickerSheet.js';
import { NavigationBar, NavigationBarRight } from '#/components/NavigationBar.js';
import { FromToAccountsCard } from '#/components/Transfer/FromToAccountsCard.js';
import { TransferSubmitBar } from '#/components/Transfer/TransferSubmitBar.js';
import { formatPortfolioUSD } from '#/helpers/formatPortfolioUSD.js';
import { formatTokenAmount } from '#/helpers/swap/formatSwapAmount.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';
import { resolveTransferQuickTokenAmount, resolveTransferQuickUsdAmount } from '#/helpers/transfer/quickAmount.js';
import { transferSearchSchema } from '#/helpers/transfer/transferSearch.js';
import { useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';
import { useTransferFlow } from '#/hooks/useTransferFlow.js';

export const Route = createFileRoute('/transfer')({
    validateSearch: transferSearchSchema,
    component: TransferRoute,
});

/** A Transfer with Cards on either side needs the Cards account; the guard offers Connect until it exists. */
function TransferRoute() {
    const { from, to } = Route.useSearch();
    const navigate = useNavigate();
    if (from !== 'cards' && to !== 'cards') return <TransferPage />;
    return (
        <CardsAccountGuard onBack={() => navigate({ to: '/', replace: true })}>
            <TransferPage />
        </CardsAccountGuard>
    );
}

function TransferPage() {
    const search = Route.useSearch();
    const navigate = useNavigate();
    const router = useRouter();
    const canGoBack = useCanGoBack();
    const flow = useTransferFlow(search);
    const { perAccount } = useTotalPortfolioValue();
    const [pickerSide, setPickerSide] = useState<'from' | 'to' | null>(null);

    // Tokens account types token units (its input accepts the token's decimals);
    // the other accounts type USD.
    const { inputProps } = useDecimalInput({
        value: flow.amount,
        onValueChange: flow.setAmount,
        maxDecimals: flow.isTokenAmountMode ? (flow.fromToken?.swapToken?.decimals ?? 8) : 2,
    });

    // By the From account's own amount mode: a token account shows its token
    // balance, a USD account its USD balance.
    const availableCaption = (() => {
        if (flow.isFromTokenLoading) return <span className="opacity-0">-</span>;
        if (getTransferAccountDescriptor(flow.from).amountMode.asSource === 'usd') {
            return <Trans>Available: {formatPortfolioUSD(flow.availableUsd ?? 0)}</Trans>;
        }
        if (!flow.fromToken?.swapToken) return null;
        const { balance, symbol } = flow.fromToken.swapToken;
        return (
            <Trans>
                Available:{' '}
                {Number(balance ?? 0)
                    .toFixed(4)
                    .replace(/\.?0+$/, '')}{' '}
                {symbol}
            </Trans>
        );
    })();

    // Follows the typed amount whether or not it passes validation: the submit button is what
    // blocks a transfer, and an amount below the minimum needs its estimate the most.
    const receiveText = (() => {
        if (!(Number(flow.amount) > 0)) return null;
        const { receive } = flow;
        if (receive === 'loading') return <Skeleton className="inline-block h-10 w-28 rounded-full" />;
        if (receive) {
            return (
                <span>
                    ≈ {formatTokenAmount(receive.amount)} {receive.symbol}
                </span>
            );
        }
        return flow.receiveUsd > 0 ? <span>≈ {formatPortfolioUSD(flow.receiveUsd)}</span> : null;
    })();

    const pickPercentage = (rate: number) => {
        // Max before the balance and its reserve are known would overshoot what can be sent.
        if (flow.isAvailableLoading) return;
        flow.setAmount(
            flow.isTokenAmountMode && flow.fromToken?.swapToken
                ? resolveTransferQuickTokenAmount({
                      rate,
                      balance: flow.fromToken.swapToken.balance,
                      price: flow.fromToken.swapToken.price,
                      decimals: flow.fromToken.swapToken.decimals,
                      reserve: flow.reserveTokenAmount,
                  })
                : resolveTransferQuickUsdAmount({
                      rate,
                      availableUsd: flow.availableUsd,
                      reserveUsd: flow.reserveUsd,
                  }),
        );
    };

    const handleSubmit = () => {
        if (flow.validation || flow.isPending) return;
        captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_TRANSFER_SUBMIT_CLICK, {
            transfer_from: flow.from,
            transfer_to: flow.to,
            amount_usd: flow.amountUsd,
        });
        flow.execute();
    };

    return (
        <main className="ui-v2 flex min-h-screen w-full flex-col bg-pageBg">
            {/* Back returns to the page that opened Transfer (the sub-account page keeps
                its state); a Transfer opened directly falls back to home. */}
            <NavigationBar onBack={() => (canGoBack ? router.history.back() : navigate({ to: '/', replace: true }))}>
                <Trans>Transfer</Trans>
                {/* Every destination account has a QR deposit flow of its own (the
                    whitelist one for predictions/perps, FW-8386), except Cards, whose
                    deposit entry is this Transfer itself (FW-8222): the shortcut would
                    round-trip back here (FW-8342). */}
                {flow.to !== 'cards' && (
                    <NavigationBarRight>
                        <IconButton
                            icon={QrcodeIcon}
                            label={t`Deposit`}
                            size="lg"
                            className="text-ui-v2-text-primary hover:bg-ui-v2-surface-elevated active:bg-ui-v2-surface-elevated"
                            onClick={() => {
                                // Explicit QR entry for perps, so its funnel telemetry fires (#11606).
                                if (flow.to === 'perps') {
                                    captureWalletTelemetryEvent(
                                        WalletTelemetryEventId.PERPS_DEPOSIT_VIA_CRYPTO_CLICK,
                                        {},
                                    );
                                }
                                navigate({ to: '/deposit', search: { account: flow.to ?? 'tokens' } });
                            }}
                        />
                    </NavigationBarRight>
                )}
            </NavigationBar>

            <div className="flex w-full flex-1 flex-col justify-between gap-4 px-4 pb-4 pt-2">
                <FromToAccountsCard
                    from={flow.from}
                    to={flow.to}
                    onOpenFromPicker={() => setPickerSide('from')}
                    onOpenToPicker={() => setPickerSide('to')}
                    onSwapDirection={flow.swapDirection}
                    fromToken={flow.fromToken}
                    isFromTokenLoading={flow.isFromTokenLoading}
                    onPickFromToken={flow.pickFromToken}
                    canPickFromToken={flow.canPickFromToken}
                    amountInputProps={inputProps}
                    amountPlaceholder={flow.isTokenAmountMode ? '0' : '$0'}
                    availableCaption={availableCaption}
                    toBalanceCaption={
                        <Trans>
                            Balance: {flow.to ? formatPortfolioUSD(flow.toBalanceUsd ?? perAccount[flow.to] ?? 0) : '-'}
                        </Trans>
                    }
                    receiveText={receiveText}
                />

                <TransferSubmitBar
                    minUsd={flow.minUsd}
                    validation={flow.validation}
                    fee={flow.fee}
                    isPending={flow.isPending}
                    onPickPercentage={pickPercentage}
                    onSubmit={handleSubmit}
                />
            </div>

            <AccountPickerSheet
                open={pickerSide !== null}
                onClose={() => setPickerSide(null)}
                title={<Trans>Choose Account</Trans>}
                options={(pickerSide === 'from' ? flow.fromCandidates : flow.toCandidates).map((account) => ({
                    account,
                    label: portfolioAccountLabel(account),
                }))}
                onSelect={(account) => {
                    if (pickerSide === 'from') flow.setFrom(account);
                    else if (pickerSide === 'to') flow.setTo(account);
                }}
            />
        </main>
    );
}
