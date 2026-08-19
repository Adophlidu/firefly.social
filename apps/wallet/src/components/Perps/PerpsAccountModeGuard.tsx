import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import {
    normalizePerpsAbstractionMode,
    type PerpsWalletClient,
    shouldAutoSwitchToUnified,
} from '@dimensiondev/perps-core';
import {
    perpsAccountQueryOptions,
    type PerpsAddress,
    perpsQueryKeys,
    perpsSpotAccountQueryOptions,
    perpsUserAbstractionQueryOptions,
    usePerpsClient,
} from '@dimensiondev/perps-react';
import { Trans } from '@lingui/react/macro';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { memo, type PropsWithChildren, useCallback, useEffect, useRef } from 'react';
import { useConnectors, useWalletClient } from 'wagmi';

import { LoadingPanel } from '#/components/LoadingPanel.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { getPerpsAccountModeRequirement } from '#/components/Perps/perpsAccountMode.js';
import { PerpsFundingGuide } from '#/components/Perps/PerpsFundingGuide.js';
import { Button } from '#/components/ui/button.js';
import { invalidatePerpsQueries } from '#/helpers/invalidatePerpsQueries.js';
import { capturePerpsWalletEventAndWait } from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { withSkipPinCodeCheck } from '#/helpers/withSkipPinCodeCheck.js';
import { useEmbeddedEvmWalletContext } from '#/hooks/useCachedWalletAddresses.js';

const USDC_TOKEN_INDEX = 0;
const DEFAULT_ACCOUNT_REFETCH_INTERVAL = 3000;

interface Props extends PropsWithChildren {
    allowAccessWithoutUnified?: boolean;
}

export const PerpsAccountModeGuard = memo(function PerpsAccountModeGuard({
    allowAccessWithoutUnified = false,
    children,
}: Props) {
    const client = usePerpsClient();
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const connectors = useConnectors();
    const { address, isLoading: isWalletLoading } = useEmbeddedEvmWalletContext();
    const perpsAddress = address as PerpsAddress | null;
    const { data: walletClient } = useWalletClient({
        connector: connectors.find((connector) => connector.id === PRIVY_CONNECTOR_ID),
    });
    const queryAddress = perpsAddress ?? '0x0000000000000000000000000000000000000000';
    const enabled = Boolean(perpsAddress);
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
    const attemptedForAddressRef = useRef<string | null>(null);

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

    useEffect(() => {
        if (!perpsAddress || !walletClient) return;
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
    }, [mode, perpAccountValue, perpsAddress, spotUsdcTotal, switchToUnified, walletClient]);

    if (allowAccessWithoutUnified) return children;

    const isLoading =
        isWalletLoading ||
        !perpsAddress ||
        !walletClient ||
        abstraction.isPending ||
        account.isPending ||
        spotAccount.isPending;
    if (isLoading || isSwitching || (requirement === 'auto-switch' && !switchMutation.isError)) {
        return (
            <AccountModePage>
                <LoadingPanel className="h-auto flex-1">
                    {isSwitching || requirement === 'auto-switch' ? (
                        <Trans>Switching to Unified Account…</Trans>
                    ) : (
                        <Trans>Checking account mode…</Trans>
                    )}
                </LoadingPanel>
            </AccountModePage>
        );
    }

    const queryError = abstraction.error ?? account.error ?? spotAccount.error;
    if (queryError) {
        const handleRetry = () => {
            void Promise.all([abstraction.refetch(), account.refetch(), spotAccount.refetch()]);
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

    if (requirement === 'allowed') return children;

    if (requirement === 'needs-funding') {
        return <PerpsFundingGuide onBack={handleBackToWallet} onFund={handleFundPerps} />;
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

interface AccountModeNoticeProps {
    title: React.ReactNode;
    description: React.ReactNode;
    actionLabel: React.ReactNode;
    onAction: () => void;
    error?: React.ReactNode;
    secondaryActionLabel?: React.ReactNode;
    onSecondaryAction?: () => void;
}

function AccountModeNotice({
    title,
    description,
    actionLabel,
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
