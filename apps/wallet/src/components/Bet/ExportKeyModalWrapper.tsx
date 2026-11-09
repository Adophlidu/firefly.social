import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useCopyText } from '@dimensiondev/hooks/useCopyText';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { KeyIcon } from '@dimensiondev/icons/KeyIcon';
import { ShieldIcon } from '@dimensiondev/icons/ShieldIcon';
import { Trans } from '@lingui/react/macro';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useConnectors, useSignMessage } from 'wagmi';

import { Button } from '#/components/Button.js';
import {
    DialogOrDrawer,
    DialogOrDrawerContent,
    DialogOrDrawerHeader,
    DialogOrDrawerTitle,
} from '#/components/DialogOrDrawer.js';
import type { RouteModalProps } from '#/configs/modalRoutes.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

function ExportPrivateKeyResult({
    privateKey,
    proxyWalletAddress,
    depositWalletAddress,
}: {
    privateKey: string;
    proxyWalletAddress?: string;
    depositWalletAddress?: string;
}) {
    const [copied, handleCopy] = useCopyText('');
    const onCopy = () => {
        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_PRIVATE_KEY_COPY_CLICK, {
            proxy_wallet_address: proxyWalletAddress,
            deposit_wallet_address: depositWalletAddress,
        });
        handleCopy(privateKey);
    };
    return (
        <div className="flex h-[252px] flex-col items-center justify-center gap-6">
            <div className="flex items-center gap-2">
                <AlertCircleIcon color="#ff3545" className="text-danger" width={24} height={24} />
                <p className="text-sm font-semibold text-danger">
                    <Trans>Keep it safe and do not share</Trans>
                </p>
            </div>
            <div
                className="cursor-pointer break-all rounded-2xl border px-6 py-3 text-center text-sm font-semibold"
                onClick={onCopy}
                role="button"
            >
                {privateKey}
            </div>
            <div className="flex cursor-pointer items-center gap-2" onClick={onCopy}>
                {copied ? (
                    <CheckIcon width={16} height={16} className="text-success" />
                ) : (
                    <CopyIcon width={16} height={16} />
                )}
                <span className="text-sm font-semibold text-second">
                    {copied ? <Trans>Copied</Trans> : <Trans>Copy to clipboard</Trans>}
                </span>
            </div>
        </div>
    );
}

export function ExportKeyModalWrapper({ modalType, open, onClose }: RouteModalProps) {
    const [confirmed, setConfirmed] = useState(false);
    const { mutateAsync: signMessage } = useSignMessage();
    const connectors = useConnectors();
    const [privateKey, setPrivateKey] = useState('');
    const { data: account } = useSuspenseQuery(getPolymarketAccountQueryOptions());

    useEffect(() => {
        if (open) {
            captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_VIEW_PRIVATE_KEY_PANEL_OPEN, {});
        }
    }, [open]);

    const [{ loading: exporting }, exportPrivateKey] = useAsyncFn(async () => {
        const message = `Export Polymarket Private Key ${Date.now()}`;
        const signature = await signMessage({
            message,
            connector: connectors.find((c) => c.id === PRIVY_CONNECTOR_ID),
        });
        const pk = await getFireflyEndpoint().exportPolymarketPrivateKey(message, signature);
        return pk;
    }, [signMessage, connectors]);

    return (
        <DialogOrDrawer open={open} onOpenChange={(isOpen) => !isOpen && onClose(modalType)}>
            <DialogOrDrawerContent>
                <div className="flex w-full flex-col">
                    <DialogOrDrawerHeader className="shrink-0 !flex-row">
                        <DialogOrDrawerTitle className="flex justify-start">
                            <Trans>Your Private Key</Trans>
                        </DialogOrDrawerTitle>
                    </DialogOrDrawerHeader>
                    <div className="flex min-h-0 grow flex-col gap-6">
                        {confirmed && !exporting ? (
                            <>
                                <ExportPrivateKeyResult
                                    privateKey={privateKey}
                                    proxyWalletAddress={account?.proxyAddress}
                                    depositWalletAddress={account?.address}
                                />
                                <Button
                                    className="font-bold"
                                    onClick={() => onClose(modalType)}
                                    variant="primary"
                                    rounded
                                >
                                    <Trans>Done</Trans>
                                </Button>
                            </>
                        ) : (
                            <>
                                <div className="flex flex-col items-center gap-2">
                                    <ShieldIcon color="#ff3545" width={60} height={60} />
                                    <p className="mt-4 text-second">
                                        <Trans>Keep Your Recovery Phrase Safe</Trans>
                                    </p>
                                    <div className="flex flex-col gap-2">
                                        <div className="flex items-center gap-2">
                                            <KeyIcon color="#ff3545" width={24} height={24} className="shrink-0" />
                                            <p className="text-sm font-semibold text-main">
                                                <Trans>Your recovery phrase is like a password, keep it secret.</Trans>
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <AlertCircleIcon
                                                color="#ff3545"
                                                width={24}
                                                height={24}
                                                className="shrink-0"
                                            />
                                            <p className="text-sm font-semibold text-main">
                                                <Trans>
                                                    We do not recommend ever sharing it with any app or person.
                                                </Trans>
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <Button
                                    className="font-bold"
                                    onClick={async () => {
                                        captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_SHOW_PRIVATE_KEY, {
                                            proxy_wallet_address: account?.proxyAddress,
                                            deposit_wallet_address: account?.address,
                                        });
                                        // Only move past the warning view once the key
                                        // actually exists: rejecting the signature review
                                        // keeps the user on this view instead of an empty
                                        // result sheet.
                                        const pk = await exportPrivateKey().catch(() => null);
                                        if (pk) {
                                            setPrivateKey(pk);
                                            setConfirmed(true);
                                        }
                                    }}
                                    variant="danger"
                                    rounded
                                    loading={exporting}
                                    disabled={exporting}
                                >
                                    <Trans>I understand</Trans>
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            </DialogOrDrawerContent>
        </DialogOrDrawer>
    );
}
