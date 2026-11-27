import {
    formatPerpsBuilderMaxFeeRate,
    isPerpsBuilderFeeApproved,
    normalizePerpsAbstractionMode,
    type PerpsWalletClient,
    shouldAutoSwitchToUnified,
} from '@dimensiondev/perps-core';
import {
    perpsAccountQueryOptions,
    type PerpsAddress,
    perpsMaxBuilderFeeQueryOptions,
    perpsQueryKeys,
    perpsSpotAccountQueryOptions,
    perpsUserAbstractionQueryOptions,
    usePerpsClient,
} from '@dimensiondev/perps-react';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import {
    createContext,
    memo,
    type PropsWithChildren,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
} from 'react';

import { Button } from '#/components/Button.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import {
    getPerpsAccountModeRequirement,
    isAwaitingFreshPerpsState,
    needsPerpsBalances,
    type PerpsAccountModeRequirement,
} from '#/components/Perps/perpsAccountMode.js';
import { PerpsFundingGuide } from '#/components/Perps/PerpsFundingGuide.js';
import { invalidatePerpsQueries } from '#/helpers/invalidatePerpsQueries.js';
import { canBindPerpsReferral } from '#/helpers/perpsFeeConfig.js';
import { capturePerpsWalletEvent, capturePerpsWalletEventAndWait } from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';
import { usePerpsWalletClient } from '#/hooks/perps/usePerpsWalletClient.js';
import { usePrefetchPerpsAccountGate } from '#/hooks/perps/usePrefetchPerpsAccountGate.js';
import { useEmbeddedEvmWalletContext } from '#/hooks/useCachedWalletAddresses.js';
import { perpsFeeConfigQueryOptions } from '#/queries/perpsFeeConfigQueryOptions.js';

const USDC_TOKEN_INDEX = 0;
const DEFAULT_ACCOUNT_REFETCH_INTERVAL = 3000;
const EMPTY_ADDRESS = '0x0000000000000000000000000000000000000000';

/** What the guarded page needs to know about the account checks (#11611): gate actions, not the whole page. */
export interface PerpsAccountModeState {
    /** Checks (account mode, balances, fee approval) are still running. */
    isChecking: boolean;
    requirement: PerpsAccountModeRequirement;
    /**
     * Set when the guard left the service fee approval to the page (`deferBuilderFee`) and the
     * approval is still missing: the page approves as part of its own first action.
     */
    pendingBuilderFee?: {
        /** The fee per order, formatted ("0.05%"). */
        feeRate: string;
        approve: () => Promise<void>;
    };
}

const PerpsAccountModeContext = createContext<PerpsAccountModeState | null>(null);

/** Outside a guard nothing blocks: consumers see the checks as done and passing. */
export function usePerpsAccountMode(): PerpsAccountModeState {
    return useContext(PerpsAccountModeContext) ?? { isChecking: false, requirement: 'allowed' };
}

interface Props extends PropsWithChildren {
    allowAccessWithoutUnified?: boolean;
    /** Render the children for an unfunded account instead of the funding guide; they gate on funds themselves. */
    allowUnfunded?: boolean;
    /**
     * Render the children while the checks run instead of the full-screen loader; only user-action
     * outcomes (funding guide, switch or fee confirmation, errors) take the page over (#11611).
     */
    background?: boolean;
    /**
     * Do not stop at the service fee approval screen: render the children and hand them the
     * approval through `pendingBuilderFee`. For the order form, whose first order approves the
     * fee, so a new trader meets the form instead of a consent page.
     */
    deferBuilderFee?: boolean;
}

export const PerpsAccountModeGuard = memo(function PerpsAccountModeGuard({
    allowAccessWithoutUnified = false,
    allowUnfunded = false,
    background = false,
    deferBuilderFee = false,
    children,
}: Props) {
    const client = usePerpsClient();
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const { address, isLoading: isWalletLoading } = useEmbeddedEvmWalletContext();
    const perpsAddress = address as PerpsAddress | null;
    const { data: walletClient, error: walletClientError, refetch: refetchWalletClient } = usePerpsWalletClient();
    const queryAddress = perpsAddress ?? EMPTY_ADDRESS;
    const enabled = Boolean(perpsAddress);
    // Starts the builder approval request before the fee config resolves.
    usePrefetchPerpsAccountGate(perpsAddress);
    const abstraction = useQuery({ ...perpsUserAbstractionQueryOptions(client, queryAddress), enabled });
    const defaultAccountRefetchInterval = abstraction.data === 'default' ? DEFAULT_ACCOUNT_REFETCH_INTERVAL : false;
    const account = useQuery({
        ...perpsAccountQueryOptions(client, queryAddress),
        enabled,
        refetchInterval: defaultAccountRefetchInterval,
    });
    const spotAccount = useQuery({
        ...perpsSpotAccountQueryOptions(client, queryAddress),
        enabled,
        refetchInterval: defaultAccountRefetchInterval,
    });
    const feeConfig = useQuery(perpsFeeConfigQueryOptions());
    const builder = feeConfig.data?.builder;
    const referralCode = feeConfig.data?.referralCode;
    const builderApproval = useQuery({
        ...perpsMaxBuilderFeeQueryOptions(client, queryAddress, builder?.address ?? EMPTY_ADDRESS),
        enabled: enabled && Boolean(builder),
    });
    const referral = useQuery({
        queryKey: [...perpsQueryKeys.all, 'referral', queryAddress] as const,
        queryFn: ({ signal }) => client.info.referral({ user: queryAddress }, signal),
        enabled: enabled && Boolean(referralCode),
    });
    const attemptedForAddressRef = useRef<string | null>(null);
    const referralAttemptedForAddressRef = useRef<string | null>(null);

    const mode = normalizePerpsAbstractionMode(abstraction.data);
    const perpAccountValue = account.data?.marginSummary?.accountValue;
    const spotUsdcTotal = spotAccount.data?.balances.find((balance) => balance.token === USDC_TOKEN_INDEX)?.total;
    const isFunded = shouldAutoSwitchToUnified({
        enabled: true,
        mode,
        perpAccountValue,
        spotUsdcTotal,
        alreadyAttempted: false,
    });
    const requirement = getPerpsAccountModeRequirement(mode, isFunded);
    const waitsOnBalances = needsPerpsBalances(mode);

    const switchMutation = useMutation({
        mutationFn: () =>
            withSkipPinCodeCheck(async () => {
                if (!perpsAddress || !walletClient) throw new Error('Wallet is unavailable.');
                await client.createExchangeClient(walletClient as PerpsWalletClient).userSetAbstraction({
                    user: perpsAddress,
                    abstraction: 'unifiedAccount',
                });
                return perpsAddress;
            }),
        async onSuccess(switchedAddress) {
            queryClient.setQueryData(perpsQueryKeys.userAbstraction(switchedAddress), 'unifiedAccount');
            await invalidatePerpsQueries(queryClient);
        },
    });
    const { isPending: isSwitching, mutate: switchToUnified } = switchMutation;

    const builderFeeMutation = useMutation({
        mutationFn: () =>
            withSkipPinCodeCheck(async () => {
                if (!perpsAddress || !walletClient || !builder) throw new Error('Wallet is unavailable.');
                await client.createExchangeClient(walletClient as PerpsWalletClient).approveBuilderFee({
                    builder: builder.address,
                    maxFeeRate: formatPerpsBuilderMaxFeeRate(builder.fee),
                });
                return { address: perpsAddress, builder };
            }),
        onSuccess({ address: approvedAddress, builder: approvedBuilder }) {
            queryClient.setQueryData(
                perpsQueryKeys.maxBuilderFee(approvedAddress, approvedBuilder.address),
                approvedBuilder.fee,
            );
        },
    });

    // Binding the referral code never blocks trading: Hyperliquid rejects it once the user has a referrer
    // or enough volume, and the code may not be registered yet, so a failure is only retried next session.
    const { mutate: bindReferral } = useMutation({
        mutationFn: (code: string) =>
            withSkipPinCodeCheck(async () => {
                if (!walletClient) throw new Error('Wallet is unavailable.');
                await client.createExchangeClient(walletClient as PerpsWalletClient).setReferrer({ code });
            }),
        onSettled() {
            void referral.refetch();
        },
    });
    const handleBackToWallet = useCallback(() => {
        navigate({ to: '/', replace: true });
    }, [navigate]);
    const handleFundPerps = useCallback(async () => {
        try {
            if (perpsAddress) {
                await capturePerpsWalletEventAndWait(WalletTelemetryEventId.PERPS_ADD_FUNDS_OPEN_SUCCESS, {
                    firefly_wallet_address: perpsAddress,
                });
            }
        } finally {
            await navigate({ to: '/perps/deposit' });
        }
    }, [navigate, perpsAddress]);
    const handleDepositViaCrypto = useCallback(() => {
        // Explicit QR entry, so telemetry fires (the Quick Actions picker stays silent).
        capturePerpsWalletEvent(WalletTelemetryEventId.PERPS_DEPOSIT_VIA_CRYPTO_CLICK, {});
        navigate({ to: '/deposit', search: { account: 'perps' } });
    }, [navigate]);
    const handleWithdraw = useCallback(async () => {
        try {
            if (perpsAddress) {
                await capturePerpsWalletEventAndWait(WalletTelemetryEventId.PERPS_WITHDRAW_FUNDS_OPEN_SUCCESS, {
                    firefly_wallet_address: perpsAddress,
                });
            }
        } finally {
            await navigate({ to: '/perps/withdraw' });
        }
    }, [navigate, perpsAddress]);

    // A prefetched "default" may be outdated; switching on it would send a needless request.
    const isModeUnconfirmed = isAwaitingFreshPerpsState(true, abstraction);
    useEffect(() => {
        if (!perpsAddress || !walletClient || isModeUnconfirmed) return;
        if (
            !shouldAutoSwitchToUnified({
                enabled: true,
                mode,
                perpAccountValue,
                spotUsdcTotal,
                alreadyAttempted: attemptedForAddressRef.current === perpsAddress,
            })
        ) {
            return;
        }

        attemptedForAddressRef.current = perpsAddress;
        switchToUnified();
    }, [isModeUnconfirmed, mode, perpAccountValue, perpsAddress, spotUsdcTotal, switchToUnified, walletClient]);

    const isBuilderFeeApproved = !builder || isPerpsBuilderFeeApproved(builderApproval.data, builder);
    // The builder fee only matters once the account is unified; funding and switching never wait on it.
    const checksBuilderFee = requirement === 'allowed' && Boolean(builder);
    const canBindReferral = canBindPerpsReferral(referral.data);
    useEffect(() => {
        if (!perpsAddress || !walletClient || !referralCode) return;
        if (requirement !== 'allowed' || !isBuilderFeeApproved || !canBindReferral) return;
        if (referralAttemptedForAddressRef.current === perpsAddress) return;

        referralAttemptedForAddressRef.current = perpsAddress;
        bindReferral(referralCode);
    }, [bindReferral, canBindReferral, isBuilderFeeApproved, perpsAddress, referralCode, requirement, walletClient]);

    const isLoading =
        isWalletLoading ||
        !perpsAddress ||
        !walletClient ||
        abstraction.isPending ||
        (waitsOnBalances && (account.isPending || spotAccount.isPending)) ||
        feeConfig.isPending ||
        (checksBuilderFee && builderApproval.isPending) ||
        isAwaitingFreshPerpsState(mode !== 'UNIFIED_ACCOUNT', abstraction) ||
        (waitsOnBalances &&
            (isAwaitingFreshPerpsState(!isFunded, account) || isAwaitingFreshPerpsState(!isFunded, spotAccount))) ||
        (checksBuilderFee && isAwaitingFreshPerpsState(!isBuilderFeeApproved, builderApproval));
    const isAutoSwitching = requirement === 'auto-switch' && !switchMutation.isError;
    const isChecking = isLoading || isSwitching || isAutoSwitching;

    const { mutateAsync: approveBuilderFee } = builderFeeMutation;
    const defersBuilderFee = deferBuilderFee && requirement === 'allowed' && Boolean(builder) && !isBuilderFeeApproved;
    const accountModeState = useMemo<PerpsAccountModeState>(
        () => ({
            isChecking,
            requirement,
            pendingBuilderFee:
                defersBuilderFee && builder
                    ? {
                          feeRate: formatPerpsBuilderMaxFeeRate(builder.fee),
                          approve: async () => void (await approveBuilderFee()),
                      }
                    : undefined,
        }),
        [approveBuilderFee, builder, defersBuilderFee, isChecking, requirement],
    );

    // One report per mount of how long the checks took (#11611); the deposit page opts out, it
    // never blocks on them.
    const checksStartedAtRef = useRef(performance.now());
    const checksReportedRef = useRef(false);
    useEffect(() => {
        if (allowAccessWithoutUnified || isChecking || requirement === 'loading' || checksReportedRef.current) return;
        checksReportedRef.current = true;
        capturePerpsWalletEvent(WalletTelemetryEventId.PERPS_ACCOUNT_MODE_RESOLVED, {
            duration_ms: Math.round(performance.now() - checksStartedAtRef.current),
            requirement,
        });
    }, [allowAccessWithoutUnified, isChecking, requirement]);

    const childrenWithProvider = (
        <PerpsAccountModeContext.Provider value={accountModeState}>{children}</PerpsAccountModeContext.Provider>
    );

    if (allowAccessWithoutUnified) return childrenWithProvider;

    // Without this the guard would wait on `walletClient` forever.
    if (walletClientError) {
        return (
            <AccountModeNotice
                title={<Trans>Unable to verify account mode</Trans>}
                description={<Trans>Check your connection and try again.</Trans>}
                actionLabel={<Trans>Try again</Trans>}
                onAction={() => void refetchWalletClient()}
            />
        );
    }

    if (background && isChecking) {
        return (
            <div className="flex min-h-0 w-full flex-1 flex-col">
                {isSwitching || isAutoSwitching ? (
                    <AccountModeStrip>
                        <Trans>Switching to Unified Account…</Trans>
                    </AccountModeStrip>
                ) : null}
                {childrenWithProvider}
            </div>
        );
    }
    if (isChecking) {
        return (
            <AccountModePage>
                <LoadingPanel className="h-auto flex-1">
                    {isSwitching || isAutoSwitching ? (
                        <Trans>Switching to Unified Account…</Trans>
                    ) : (
                        <Trans>Checking account mode…</Trans>
                    )}
                </LoadingPanel>
            </AccountModePage>
        );
    }

    const queryError =
        abstraction.error ??
        (waitsOnBalances ? (account.error ?? spotAccount.error) : null) ??
        (checksBuilderFee ? builderApproval.error : null);
    if (queryError) {
        const handleRetry = () => {
            void Promise.all([
                abstraction.refetch(),
                account.refetch(),
                spotAccount.refetch(),
                checksBuilderFee ? builderApproval.refetch() : undefined,
            ]);
        };
        return (
            <AccountModeNotice
                title={<Trans>Unable to verify account mode</Trans>}
                description={<Trans>Check your connection and try again.</Trans>}
                actionLabel={<Trans>Try again</Trans>}
                onAction={handleRetry}
            />
        );
    }

    if (requirement === 'allowed') {
        if (!builder || isBuilderFeeApproved || deferBuilderFee) return childrenWithProvider;

        const feeRate = formatPerpsBuilderMaxFeeRate(builder.fee);
        const hasApproveError = builderFeeMutation.isError;
        return (
            <AccountModeNotice
                title={<Trans>Approve service fee</Trans>}
                description={
                    <Trans>
                        Firefly charges a {feeRate} service fee on each Perpetuals order. Approve it once to start
                        trading.
                    </Trans>
                }
                error={hasApproveError ? <Trans>Unable to enable trading. Please try again.</Trans> : undefined}
                actionLabel={
                    builderFeeMutation.isPending ? (
                        <Trans>Approving…</Trans>
                    ) : hasApproveError ? (
                        <Trans>Try again</Trans>
                    ) : (
                        <Trans>Approve and start trading</Trans>
                    )
                }
                actionDisabled={builderFeeMutation.isPending}
                onAction={() => builderFeeMutation.mutate()}
            />
        );
    }

    if (requirement === 'needs-funding') {
        if (allowUnfunded) return childrenWithProvider;
        return (
            <PerpsFundingGuide
                onBack={handleBackToWallet}
                onFund={handleFundPerps}
                onDepositViaCrypto={handleDepositViaCrypto}
            />
        );
    }

    const hasSwitchError = switchMutation.isError;
    return (
        <AccountModeNotice
            title={<Trans>Unified Account required</Trans>}
            description={
                <Trans>
                    Firefly Perpetuals only supports Unified Account. After switching, your spot balances may be used as
                    collateral for perpetuals trading.
                </Trans>
            }
            error={hasSwitchError ? <Trans>Unable to switch account mode. Please try again.</Trans> : undefined}
            actionLabel={hasSwitchError ? <Trans>Try again</Trans> : <Trans>Switch to Unified Account</Trans>}
            onAction={() => switchToUnified()}
            secondaryActionLabel={<Trans>Withdraw</Trans>}
            onSecondaryAction={() => void handleWithdraw()}
        />
    );
});

function AccountModePage({ children }: PropsWithChildren) {
    return (
        <div className="flex min-h-0 w-full flex-1 flex-col bg-white text-lightTextMain dark:bg-neutral-950 dark:text-neutral-50">
            <NavigationBar>
                <Trans>Perpetuals</Trans>
            </NavigationBar>
            {children}
        </div>
    );
}

/** Non-blocking stand-in for the full-page loader in background mode. */
function AccountModeStrip({ children }: PropsWithChildren) {
    return (
        <div
            role="status"
            className="flex shrink-0 items-center justify-center gap-2 bg-lightBg px-4 py-2 text-xs text-second"
        >
            <LoadingIcon size="sm" />
            {children}
        </div>
    );
}

interface AccountModeNoticeProps {
    title: React.ReactNode;
    description: React.ReactNode;
    actionLabel: React.ReactNode;
    actionDisabled?: boolean;
    onAction: () => void;
    error?: React.ReactNode;
    secondaryActionLabel?: React.ReactNode;
    onSecondaryAction?: () => void;
}

function AccountModeNotice({
    title,
    description,
    actionLabel,
    actionDisabled,
    onAction,
    error,
    secondaryActionLabel,
    onSecondaryAction,
}: AccountModeNoticeProps) {
    return (
        <AccountModePage>
            <main className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 pb-11 text-center">
                <div className="w-full max-w-sm">
                    <h1 className="text-xl font-bold leading-7">{title}</h1>
                    <p className="mt-3 text-sm leading-5 text-second">{description}</p>
                    {error ? <p className="mt-3 text-sm leading-5 text-danger">{error}</p> : null}
                    <Button
                        type="button"
                        variant="primary"
                        rounded
                        className="mt-8 h-12 w-full text-base font-bold"
                        disabled={actionDisabled}
                        onClick={onAction}
                    >
                        {actionLabel}
                    </Button>
                    {secondaryActionLabel && onSecondaryAction ? (
                        <Button
                            type="button"
                            variant="ghost"
                            rounded
                            className="mt-2 h-11 w-full text-sm font-semibold text-second"
                            onClick={onSecondaryAction}
                        >
                            {secondaryActionLabel}
                        </Button>
                    ) : null}
                </div>
            </main>
        </AccountModePage>
    );
}
