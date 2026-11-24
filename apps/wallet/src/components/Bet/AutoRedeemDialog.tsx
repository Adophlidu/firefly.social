import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { Button } from '#/components/Button.js';
import {
    DialogOrDrawer,
    DialogOrDrawerContent,
    DialogOrDrawerHeader,
    DialogOrDrawerTitle,
} from '#/components/DialogOrDrawer.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useAutoRedeem } from '#/hooks/useAutoRedeem.js';
import type { PolymarketAutoRedeemAction } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';

interface AutoRedeemDialogProps {
    action: PolymarketAutoRedeemAction;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

/**
 * Turn On / Turn Off confirmation for Polymarket Auto Redeem. Plain props, not a modal route:
 * it must stack on the locally controlled claim drawer.
 */
export function AutoRedeemDialog({ action, open, onOpenChange }: AutoRedeemDialogProps) {
    const { data: account } = useQuery(getPolymarketAccountQueryOptions());
    const setAutoRedeem = useAutoRedeem(account, () => onOpenChange(false));
    const isEnable = action === 'enable';
    const openReportedRef = useRef(false);

    useEffect(() => {
        if (!open) {
            openReportedRef.current = false;
        } else if (account && !openReportedRef.current) {
            // Once per open: the account object changes when a toggle succeeds while the dialog is still open.
            openReportedRef.current = true;
            captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_AUTO_REDEEM_OPEN_SUCCESS, {
                action,
                proxy_wallet_address: account.proxyAddress,
            });
        }
    }, [open, action, account]);

    const handleConfirm = () => {
        if (!account) return;
        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_AUTO_REDEEM_CLICK, {
            action,
            proxy_wallet_address: account.proxyAddress,
        });
        setAutoRedeem.mutate(action);
    };

    return (
        <DialogOrDrawer open={open} onOpenChange={(next) => !setAutoRedeem.isPending && onOpenChange(next)}>
            <DialogOrDrawerContent className="w-full gap-6 rounded-t-2xl p-6" bodyClassName="gap-6 p-0">
                <DialogOrDrawerHeader className="shrink-0 !flex-row">
                    <DialogOrDrawerTitle className="flex justify-start">
                        {isEnable ? <Trans>Enable Auto Redeem</Trans> : <Trans>Disable Auto Redeem</Trans>}
                    </DialogOrDrawerTitle>
                </DialogOrDrawerHeader>
                <div className="flex min-h-0 flex-col gap-6">
                    <p className="text-center text-sm font-medium leading-5 text-second">
                        {isEnable ? (
                            <Trans>
                                Automatically claim your winnings and close resolved markets. Once enabled, resolved
                                positions will be settled into your balance without manual actions.
                            </Trans>
                        ) : (
                            <Trans>
                                Are you sure you want to disable Auto Redeem? You will need to manually claim winnings
                                and close resolved markets.
                            </Trans>
                        )}
                    </p>
                    <Button
                        type="button"
                        size="lg"
                        variant={isEnable ? 'primary' : 'danger'}
                        className="h-10 w-full shrink-0 rounded-full font-bold"
                        loading={setAutoRedeem.isPending}
                        disabled={setAutoRedeem.isPending || !account}
                        onClick={handleConfirm}
                    >
                        {isEnable ? <Trans>Turn On</Trans> : <Trans>Turn Off</Trans>}
                    </Button>
                </div>
            </DialogOrDrawerContent>
        </DialogOrDrawer>
    );
}
