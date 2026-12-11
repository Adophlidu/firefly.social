import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { Button } from '#/components/Button.js';
import {
    DialogOrDrawer,
    DialogOrDrawerClose,
    DialogOrDrawerContent,
    DialogOrDrawerHeader,
    DialogOrDrawerTitle,
} from '#/components/DialogOrDrawer.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { type AutoRedeemMutationResult, useAutoRedeem } from '#/hooks/useAutoRedeem.js';
import type { PolymarketAutoRedeemAction } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';

interface AutoRedeemDialogProps {
    action: PolymarketAutoRedeemAction;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess?: (result: AutoRedeemMutationResult) => void;
}

/**
 * Turn On / Turn Off confirmation for Polymarket Auto Redeem. Plain props, not a modal route:
 * it must stack on the locally controlled claim drawer.
 */
export function AutoRedeemDialog({ action, open, onOpenChange, onSuccess }: AutoRedeemDialogProps) {
    const { data: account } = useQuery(getPolymarketAccountQueryOptions());
    const setAutoRedeem = useAutoRedeem(account, (result) => {
        onOpenChange(false);
        onSuccess?.(result);
    });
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
            {/* `ui-v2` scopes the UI v2 tokens (surface, text, action colours) the sheet is drawn with. */}
            <DialogOrDrawerContent
                className="ui-v2 w-full gap-2 rounded-t-3xl bg-ui-v2-surface-base px-4 pb-6 text-ui-v2-text-primary sm:rounded-t-3xl"
                bodyClassName="gap-2 p-0"
            >
                <DialogOrDrawerHeader
                    closeButton={false}
                    className="shrink-0 !flex-row items-center justify-between gap-4 bg-ui-v2-surface-base px-0 py-4"
                >
                    <DialogOrDrawerTitle className="flex grow justify-start text-base font-semibold leading-6 first:mr-0">
                        {isEnable ? <Trans>Enable Auto Redeem</Trans> : <Trans>Disable Auto Redeem</Trans>}
                    </DialogOrDrawerTitle>
                    {/* The 20px glyph is the design's; the pseudo-element keeps a 44px tap target. */}
                    <DialogOrDrawerClose asChild>
                        <button
                            type="button"
                            aria-label={t`Close`}
                            className="dark:hover:bg-darkBg relative flex size-6 shrink-0 items-center justify-center rounded text-ui-v2-text-primary outline-none transition after:absolute after:-inset-2.5 after:content-[''] hover:bg-lightBg focus-visible:ring-2 focus-visible:ring-main focus-visible:ring-offset-2"
                        >
                            <CloseIcon className="size-5" />
                        </button>
                    </DialogOrDrawerClose>
                </DialogOrDrawerHeader>
                <div className="flex w-full shrink-0 flex-col gap-4">
                    <p className="text-sm font-medium leading-5">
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
                        className={cn('h-10 w-full shrink-0 rounded-full', {
                            'bg-ui-v2-action-neutral text-ui-v2-text-on-primary shadow-none hover:bg-ui-v2-action-neutral/90':
                                isEnable,
                        })}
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
