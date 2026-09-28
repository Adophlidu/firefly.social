import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { useNavigate } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { memo, type ReactNode, useCallback, useState } from 'react';

import AddCircleIcon from '#/assets/firefly-wallet/add-circle.svg';
import { DepositModal } from '#/components/DepositModal/index.js';
import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { MaskedValue } from '#/components/FireflyWallet/MaskedValue.js';
import { ModalType } from '#/configs/modalRoutes.js';
import { formatPortfolioUSDCompact } from '#/helpers/formatPortfolioUSD.js';
import { capturePerpsWalletEventAndWait } from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useAccountActions } from '#/hooks/useAccountActions.js';
import { useTotalPortfolioValue } from '#/hooks/useTotalPortfolioValue.js';

interface SubAccountCardProps {
    label: ReactNode;
    /**
     * null → account not activated: plus affordance routing to its deposit flow.
     * undefined → still loading: skeleton.
     */
    value: string | null | undefined;
    onClick: () => void;
}

const SubAccountCard = memo(function SubAccountCard({ label, value, onClick }: SubAccountCardProps) {
    return (
        <button
            type="button"
            className="flex w-full min-w-0 cursor-pointer flex-col gap-2 rounded-lg bg-primaryBottom px-2 py-1.5 text-left duration-100 hover:bg-lightBg active:scale-[0.99]"
            onClick={onClick}
        >
            <span className="flex items-center justify-between gap-1">
                <span className="truncate text-xs leading-[14px] text-second">{label}</span>
                {value !== null && value !== undefined ? (
                    <ChevronRight size={14} className="shrink-0 text-third" />
                ) : null}
            </span>
            {value === null ? (
                <AddCircleIcon className="size-4 text-main" />
            ) : value === undefined ? (
                <span className="block h-4 w-14 animate-pulse rounded bg-lightBg" />
            ) : (
                <MaskedValue className="truncate text-[15px] font-semibold leading-4 text-main">{value}</MaskedValue>
            )}
        </button>
    );
});

/** Tokens / Predictions / Perps cards under the quick actions (Figma 2290:3131). */
export const SubAccountCardsRow = memo(function SubAccountCardsRow({ className }: { className?: string }) {
    const navigate = useNavigate();
    const perpsEnabled = envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled;
    const { perAccount, activated, isLoading } = useTotalPortfolioValue();
    const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
    const { openDeposit } = useAccountActions(useCallback(() => setIsDepositModalOpen(true), []));

    const openAccount = useCallback(
        (account: PortfolioAccount) => {
            if (account === 'tokens' && !activated.tokens) {
                openDeposit('tokens');
                return;
            }
            if (account === 'predictions' && !activated.predictions) {
                // Plus affordance always opens the account's QR crypto deposit —
                // never the swap-based flow useOpenBetDeposit falls back to.
                navigate({ to: '/bet', search: { modal: ModalType.DepositViaCrypto } });
                return;
            }
            if (account === 'perps' && !activated.perps) {
                openDeposit('perps');
                return;
            }
            void (async () => {
                if (account === 'perps') {
                    // Preserve the perps-entry open telemetry the deleted PerpsEntry fired.
                    await capturePerpsWalletEventAndWait(WalletTelemetryEventId.PERPS_ACCOUNT_OPEN_SUCCESS, {});
                }
                navigate({ to: account === 'tokens' ? '/tokens' : account === 'predictions' ? '/bet' : '/perps' });
            })();
        },
        [activated.perps, activated.predictions, activated.tokens, navigate, openDeposit],
    );

    return (
        <div
            className={classNames(
                'grid w-full grid-cols-3 gap-2 px-4 pb-2 pt-4',
                perpsEnabled ? null : 'grid-cols-2',
                className,
            )}
        >
            <SubAccountCard
                label={<Trans>Tokens</Trans>}
                value={isLoading ? undefined : activated.tokens ? formatPortfolioUSDCompact(perAccount.tokens) : null}
                onClick={() => openAccount('tokens')}
            />
            <SubAccountCard
                label={<Trans>Predictions</Trans>}
                value={
                    isLoading
                        ? undefined
                        : activated.predictions
                          ? formatPortfolioUSDCompact(perAccount.predictions)
                          : null
                }
                onClick={() => openAccount('predictions')}
            />
            {perpsEnabled ? (
                <SubAccountCard
                    label={<Trans>Perps</Trans>}
                    value={isLoading ? undefined : activated.perps ? formatPortfolioUSDCompact(perAccount.perps) : null}
                    onClick={() => openAccount('perps')}
                />
            ) : null}
            <DepositModal open={isDepositModalOpen} onClose={() => setIsDepositModalOpen(false)} />
        </div>
    );
});
