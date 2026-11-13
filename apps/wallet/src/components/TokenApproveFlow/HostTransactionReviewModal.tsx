import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { delay } from '@dimensiondev/utils/delay';
import { getChainName } from '@dimensiondev/web3/chains/getChainName';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useCallback, useState } from 'react';
import { createCallable } from 'react-call';
import { type Address, erc20Abi, formatEther, formatUnits, type Hex } from 'viem';
import { readContract } from 'wagmi/actions';

import { Button } from '#/components/Button.js';
import { ChainIcon } from '#/components/ChainIcon.js';
import {
    DialogOrDrawer,
    DialogOrDrawerContent,
    DialogOrDrawerHeader,
    DialogOrDrawerTitle,
} from '#/components/DialogOrDrawer.js';
import { config } from '#/configs/wagmiClient.js';
import { describeRedPacketSpend } from '#/helpers/evm/describeRedPacketSpend.js';
import { tryParseRedPacketCreateFromCalldata } from '#/helpers/evm/redPacketCalldata.js';
import { tryParseErc20TransferFromCalldata } from '#/helpers/evm/tokenApprovalSession.js';
import { formatTokenAmount } from '#/helpers/swap/formatSwapAmount.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

export interface HostTransactionReviewModalProps {
    hide?: boolean;
    txType: FreeGasTxType;
    walletAddress: string;
    chainId: number;
    requestOrigin?: string | null;
    to: Address;
    data: Hex;
    value?: string;
}

function shortAddress(address: string): string {
    return address.length < 12 ? address : `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex w-full items-center justify-between gap-2">
            <span className="shrink-0 text-small leading-[18px] text-second">{label}</span>
            <div className="min-w-0 break-all text-right text-small font-medium leading-[18px] text-main">
                {children}
            </div>
        </div>
    );
}

/**
 * Confirmation shown before a host-relayed transaction is submitted through the
 * gas-sponsoring relay: an ERC-20 transfer (token, recipient, amount) or a
 * red-packet creation (amount, winners, contract), plus the requesting site and chain.
 * A red packet whose calldata cannot be decoded falls back to contract + raw value.
 */
export const HostTransactionReviewModal = createCallable<HostTransactionReviewModalProps, boolean>(
    function HostTransactionReviewModalComponent({
        call,
        hide,
        txType,
        walletAddress,
        chainId,
        requestOrigin,
        to,
        data,
        value,
    }) {
        const [open, setOpen] = useState(true);
        const transfer = txType === FreeGasTxType.TokenTransfer ? tryParseErc20TransferFromCalldata(data) : null;
        const redPacket = txType === FreeGasTxType.RedpacketSend ? tryParseRedPacketCreateFromCalldata(data) : null;
        // ERC-20 whose symbol/decimals the amount row needs: the transfer target, or
        // the token an ERC-20 red packet locks.
        const tokenAddress = transfer ? to : redPacket?.tokenType === 1 ? redPacket.tokenAddress : null;

        const { data: tokenMeta, isLoading: metaLoading } = useQuery({
            queryKey: ['hostTransferTokenMeta', chainId, tokenAddress],
            enabled: tokenAddress !== null,
            staleTime: Infinity,
            queryFn: async () => {
                if (!tokenAddress) throw new Error('No token to read');
                const [symbol, decimals] = await Promise.all([
                    readContract(config, {
                        address: tokenAddress,
                        abi: erc20Abi,
                        functionName: 'symbol',
                        chainId,
                    }).catch(() => '?'),
                    readContract(config, {
                        address: tokenAddress,
                        abi: erc20Abi,
                        functionName: 'decimals',
                        chainId,
                    }).catch(() => 18),
                ]);
                return { symbol: String(symbol), decimals: Number(decimals) };
            },
        });

        const finish = useCallback(
            async (confirmed: boolean) => {
                setOpen(false);
                await delay(300);
                call.end(confirmed);
            },
            [call],
        );

        const nativeSymbol = config.chains.find((chain) => chain.id === chainId)?.nativeCurrency.symbol ?? '';
        const nativeValue = value ? formatTokenAmount(formatEther(BigInt(value))) : '0';
        const redPacketSpend = redPacket ? describeRedPacketSpend(redPacket, value, nativeSymbol) : null;
        // A transfer() call can still carry native value (a payable look-alike token keeps it).
        const sentLabel = transfer && value && BigInt(value) > 0n ? `${nativeValue} ${nativeSymbol}` : null;
        const warning = redPacketSpend?.warning ?? (sentLabel ? t`This transaction also sends ${sentLabel}` : null);
        const title = transfer ? t`Review transfer` : t`Review transaction`;
        const tokenAmount = (amount: bigint) =>
            metaLoading || !tokenMeta ? (
                <Skeleton className="ml-auto h-[18px] w-[120px]" />
            ) : (
                `${formatTokenAmount(formatUnits(amount, tokenMeta.decimals))} ${tokenMeta.symbol}`
            );

        return (
            <DialogOrDrawer
                open={hide ?? open}
                onClose={() => {
                    void finish(false);
                }}
            >
                <DialogOrDrawerContent
                    className="z-overlay !m-0 max-h-[90vh] w-full max-w-md overflow-y-auto"
                    bodyClassName="!p-6"
                >
                    <VisuallyHidden asChild>
                        <DialogOrDrawerHeader>
                            <DialogOrDrawerTitle>{title}</DialogOrDrawerTitle>
                        </DialogOrDrawerHeader>
                    </VisuallyHidden>

                    <div className="flex flex-col gap-6">
                        <div className="flex w-full items-center justify-between gap-2">
                            <h2 className="flex-1 text-[18px] font-bold leading-[22px] text-main">{title}</h2>
                            <IconButton
                                icon={CloseIcon}
                                label={t`Close`}
                                className="text-main"
                                onClick={() => {
                                    void finish(false);
                                }}
                            />
                        </div>

                        <div className="flex w-full flex-col gap-3 rounded-2xl border border-secondaryLine p-3">
                            <Row label={t`Wallet`}>{shortAddress(walletAddress)}</Row>
                            {transfer ? (
                                <>
                                    <Row label={t`Send`}>{tokenAmount(transfer.amount)}</Row>
                                    <Row label={t`To`}>{transfer.recipient}</Row>
                                    <Row label={t`Contract`}>{to}</Row>
                                    {sentLabel ? <Row label={t`Value`}>{sentLabel}</Row> : null}
                                </>
                            ) : redPacket ? (
                                <>
                                    <Row label={t`Action`}>
                                        <Trans>Create Lucky Drop</Trans>
                                    </Row>
                                    <Row label={t`Amount`}>
                                        {redPacketSpend?.amountLabel ?? tokenAmount(redPacket.totalAmount)}
                                    </Row>
                                    {redPacketSpend?.valueLabel ? (
                                        <Row label={t`Value`}>{redPacketSpend.valueLabel}</Row>
                                    ) : null}
                                    <Row label={t`Winners`}>{redPacket.shares.toString()}</Row>
                                    <Row label={t`Contract`}>{shortAddress(to)}</Row>
                                </>
                            ) : (
                                <>
                                    <Row label={t`Action`}>
                                        {txType === FreeGasTxType.RedpacketSend ? (
                                            <Trans>Create Lucky Drop</Trans>
                                        ) : (
                                            <Trans>Contract call</Trans>
                                        )}
                                    </Row>
                                    <Row label={t`Contract`}>{to}</Row>
                                    <Row label={t`Value`}>{`${nativeValue} ${nativeSymbol}`}</Row>
                                </>
                            )}
                            {requestOrigin ? <Row label={t`Domain`}>{requestOrigin}</Row> : null}
                            <Row label={t`Chain`}>
                                <div className="flex items-center justify-end gap-1">
                                    <ChainIcon chainId={chainId} size={13} className="shrink-0" />
                                    <span>{getChainName(chainId)}</span>
                                </div>
                            </Row>
                        </div>
                        {warning ? (
                            <div
                                role="alert"
                                className="flex w-full items-start gap-2 rounded-2xl border border-current p-3 text-left text-small font-medium leading-5 text-warn"
                            >
                                <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                                <span className="min-w-0 break-words">{warning}</span>
                            </div>
                        ) : null}
                        <Button
                            type="button"
                            variant="primary"
                            rounded
                            disabled={tokenAddress !== null && metaLoading}
                            className="h-10 w-full font-bold"
                            onClick={() => {
                                void finish(true);
                            }}
                        >
                            <Trans>Confirm</Trans>
                        </Button>
                    </div>
                </DialogOrDrawerContent>
            </DialogOrDrawer>
        );
    },
);
