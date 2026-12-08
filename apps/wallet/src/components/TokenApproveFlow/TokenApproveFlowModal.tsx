import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Input, inputFieldClassName } from '@dimensiondev/ui/Input';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { Switch } from '@dimensiondev/ui/Switch';
import { cn } from '@dimensiondev/utils/cn';
import { delay } from '@dimensiondev/utils/delay';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { getChainName } from '@dimensiondev/web3/chains/getChainName';
import { ETH_ZERO_ADDRESS } from '@dimensiondev/web3/constants';
import { multipliedBy } from '@dimensiondev/web3/numbers';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { type ChangeEvent, type ReactNode, useCallback, useMemo, useState } from 'react';
import { createCallable } from 'react-call';
import { type Address, erc20Abi, formatEther, formatUnits, type Hex, isAddress, parseUnits } from 'viem';
import { getPublicClient, readContract } from 'wagmi/actions';

import { Button } from '#/components/Button.js';
import { ChainIcon } from '#/components/ChainIcon.js';
import {
    DialogOrDrawer,
    DialogOrDrawerContent,
    DialogOrDrawerHeader,
    DialogOrDrawerTitle,
} from '#/components/DialogOrDrawer.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import { config } from '#/configs/wagmiClient.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import {
    applyAmountToTypedDataSession,
    type Eip2612PermitSession,
    encodeErc20ApproveCalldata,
    isDisplayUnlimitedAllowance,
    type Permit2SingleSession,
    resolvePermitExpiry,
    type TokenApprovalSession,
    unlimitedApprovalAmount,
} from '#/helpers/evm/tokenApprovalSession.js';
import { formatDate } from '#/helpers/formatDate.js';
import { formatTokenAmount, parseInputAmount } from '#/helpers/swap/formatSwapAmount.js';
import { coinGeckoEndpoint } from '#/providers/coingecko/index.js';

export type TokenApproveFlowModalResult =
    | { accepted: false }
    | { accepted: true; kind: 'erc20Approve'; calldata: Hex }
    | { accepted: true; kind: 'eip2612Permit' | 'permit2Single'; typedDataJson: string };

export interface TokenApproveFlowModalProps {
    hide?: boolean;
    session: TokenApprovalSession;
    walletAddress: string;
    chainId: number;
    requestOrigin?: string | null;
    /** Original tx fields for gas estimation (ERC20 approve only) */
    txBase?: Record<string, unknown>;
}

function shortAddress(addr: string): string {
    if (!addr || addr.length < 12) return addr;
    return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex w-full items-center justify-between gap-2">
            <span className="shrink-0 text-small leading-[18px] text-second">{label}</span>
            <div className="min-w-0 text-right text-small font-medium leading-[18px] text-main">{children}</div>
        </div>
    );
}

export const TokenApproveFlowModal = createCallable<TokenApproveFlowModalProps, TokenApproveFlowModalResult>(
    function TokenApproveFlowModalComponent({ call, hide, session, walletAddress, chainId, requestOrigin, txBase }) {
        const [open, setOpen] = useState(true);
        const [view, setView] = useState<'summary' | 'custom'>('summary');
        const [amount, setAmount] = useState(() => session.amount);

        const kind = session.kind;
        const tokenAddress = session.tokenAddress;
        // Permit-style requests carry the chain in the EIP-712 domain; the provider has
        // already rejected a mismatch, so show the chain the signature is bound to.
        const reviewChainId = session.kind === 'erc20Approve' ? chainId : (session.chainId ?? chainId);
        const permitExpiry = session.kind === 'erc20Approve' ? null : resolvePermitExpiry(session.expiresAt);

        const { data: tokenMeta, isLoading: metaLoading } = useQuery({
            queryKey: ['tokenApproveMeta', chainId, tokenAddress],
            staleTime: Infinity,
            queryFn: async () => {
                if (!isAddress(tokenAddress)) return { symbol: '?', decimals: 18 };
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

        const symbol = tokenMeta?.symbol ?? '…';
        const decimals = tokenMeta?.decimals ?? 18;

        const calldataForDraft = useMemo(() => {
            if (session.kind !== 'erc20Approve') return undefined;
            return encodeErc20ApproveCalldata(session.spender, amount);
        }, [session, amount]);

        const isErc20Approve = session.kind === 'erc20Approve';
        const { data: gasWeiCost, isLoading: gasLoading } = useQuery({
            queryKey: ['tokenApproveGas', chainId, walletAddress, tokenAddress, calldataForDraft, txBase],
            enabled:
                open &&
                view === 'summary' &&
                isErc20Approve &&
                !!calldataForDraft &&
                isAddress(walletAddress) &&
                isAddress(tokenAddress),
            queryFn: async () => {
                const client = getPublicClient(config, { chainId });
                if (!client) return null;
                const valueHex = txBase?.value;
                const value = typeof valueHex === 'string' && valueHex.startsWith('0x') ? BigInt(valueHex) : 0n;
                const gas = await client.estimateGas({
                    account: walletAddress as Address,
                    to: tokenAddress,
                    data: calldataForDraft as Hex,
                    value,
                });
                const fees = await client.estimateFeesPerGas().catch(() => null);
                if (fees?.maxFeePerGas) return gas * fees.maxFeePerGas;
                const gasPrice = await client.getGasPrice().catch(() => null);
                if (!gasPrice) return null;
                return gas * gasPrice;
            },
        });

        const { data: nativeTokenPrice, isLoading: priceLoading } = useQuery({
            queryKey: ['fungible', 'token-price', chainId, ETH_ZERO_ADDRESS],
            enabled: open && view === 'summary' && isErc20Approve,
            queryFn: () => coinGeckoEndpoint.getFungibleTokenPrice(chainId, ETH_ZERO_ADDRESS),
        });

        const gasUsdLabel = useMemo(() => {
            if (!gasWeiCost || !nativeTokenPrice) return null;
            const usd = multipliedBy(nativeTokenPrice, formatEther(gasWeiCost)).toString();
            return formatTokenUSD(usd, { minDisplay: 0.01 });
        }, [gasWeiCost, nativeTokenPrice]);

        const approveDisplay = useMemo(() => {
            if (isDisplayUnlimitedAllowance(amount, kind)) {
                return (
                    <span className="inline-flex items-center gap-1">
                        <Trans>Unlimited</Trans> {symbol}
                    </span>
                );
            }
            const human = formatTokenAmount(formatUnits(amount, decimals));
            return (
                <span className="inline-flex items-center gap-1">
                    {human} {symbol}
                </span>
            );
        }, [amount, decimals, kind, symbol]);

        const finishReject = useCallback(async () => {
            setOpen(false);
            await delay(300);
            call.end({ accepted: false });
        }, [call]);

        const finishAccept = useCallback(async () => {
            setOpen(false);
            await delay(300);
            if (session.kind === 'erc20Approve') {
                call.end({
                    accepted: true,
                    kind: 'erc20Approve',
                    calldata: encodeErc20ApproveCalldata(session.spender, amount),
                });
                return;
            }
            const typed =
                session.kind === 'eip2612Permit'
                    ? (session as Eip2612PermitSession)
                    : (session as Permit2SingleSession);
            call.end({
                accepted: true,
                kind: session.kind,
                typedDataJson: applyAmountToTypedDataSession(typed, amount),
            });
        }, [call, session, amount]);

        const [customUnlimited, setCustomUnlimited] = useState(() => isDisplayUnlimitedAllowance(session.amount, kind));
        const [customInput, setCustomInput] = useState(() =>
            isDisplayUnlimitedAllowance(session.amount, kind) ? '' : formatUnits(session.amount, decimals),
        );

        const openCustom = useCallback(() => {
            setCustomUnlimited(isDisplayUnlimitedAllowance(amount, kind));
            setCustomInput(isDisplayUnlimitedAllowance(amount, kind) ? '' : formatUnits(amount, decimals));
            setView('custom');
        }, [amount, decimals, kind]);

        const saveCustom = useCallback(() => {
            if (customUnlimited) {
                setAmount(unlimitedApprovalAmount(kind));
            } else {
                try {
                    const trimmed = customInput.trim();
                    if (!trimmed) {
                        enqueueErrorMessage(t`Enter an amount`);
                        return;
                    }
                    setAmount(parseUnits(trimmed, decimals));
                } catch {
                    enqueueErrorMessage(t`Invalid amount`);
                    return;
                }
            }
            setView('summary');
        }, [customInput, customUnlimited, decimals, kind]);

        const handleAmountChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
            const parsed = parseInputAmount(e.target.value);
            setCustomInput(parsed);
        }, []);

        const headerTitle = view === 'summary' ? t`Review` : t`Custom Allowance`;
        const onHeaderClose = useCallback(async () => {
            if (view === 'summary') {
                await finishReject();
            } else {
                setView('summary');
            }
        }, [view, finishReject]);

        const saveDisabled = useMemo(() => {
            if (metaLoading) return true;
            if (customUnlimited) return false;

            try {
                const trimmed = customInput.trim();
                if (!trimmed) return true;
                parseUnits(trimmed, decimals);
                return false;
            } catch {
                return true;
            }
        }, [metaLoading, customUnlimited, customInput, decimals]);

        // The approve call can carry native value too; it is sent, so it must be shown.
        const rawValue = txBase?.value;
        const sentValue = typeof rawValue === 'string' && rawValue.startsWith('0x') ? BigInt(rawValue) : 0n;
        const nativeSymbol = config.chains.find((chain) => chain.id === reviewChainId)?.nativeCurrency.symbol ?? '';
        const sentLabel = sentValue > 0n ? `${formatTokenAmount(formatEther(sentValue))} ${nativeSymbol}` : null;

        return (
            <DialogOrDrawer
                open={hide ?? open}
                onClose={() => {
                    void finishReject();
                }}
            >
                <DialogOrDrawerContent
                    className="z-overlay !m-0 max-h-[90vh] w-full max-w-md overflow-y-auto"
                    bodyClassName="!p-6"
                >
                    <VisuallyHidden asChild>
                        <DialogOrDrawerHeader>
                            <DialogOrDrawerTitle>{headerTitle}</DialogOrDrawerTitle>
                        </DialogOrDrawerHeader>
                    </VisuallyHidden>

                    <div className="flex flex-col gap-6">
                        <div className="flex w-full items-center justify-between gap-2">
                            <h2 className="flex-1 font-['Helvetica_Neue',Helvetica,Arial,sans-serif] text-[18px] font-bold leading-[22px] text-main">
                                {headerTitle}
                            </h2>
                            <IconButton
                                icon={CloseIcon}
                                label={t`Close`}
                                className="text-main"
                                onClick={() => {
                                    void onHeaderClose();
                                }}
                            />
                        </div>

                        {view === 'summary' ? (
                            <>
                                <div className="flex w-full flex-col gap-3 rounded-2xl border border-secondaryLine p-3">
                                    <SummaryRow label={t`Wallet`}>
                                        <span>{shortAddress(walletAddress)}</span>
                                    </SummaryRow>
                                    <SummaryRow label={t`Approve`}>
                                        {metaLoading ? (
                                            <Skeleton className="ml-auto h-[18px] w-[120px]" />
                                        ) : (
                                            <button
                                                type="button"
                                                className="inline-flex max-w-full items-center gap-1"
                                                onClick={openCustom}
                                            >
                                                <span className="truncate">{approveDisplay}</span>
                                                <EditIcon className="size-4 shrink-0 text-main" aria-hidden />
                                            </button>
                                        )}
                                    </SummaryRow>
                                    <SummaryRow label={t`Spender`}>
                                        <span className="break-all">{session.spender}</span>
                                    </SummaryRow>
                                    <SummaryRow label={t`Contract`}>
                                        <span className="break-all">{tokenAddress}</span>
                                    </SummaryRow>
                                    {sentLabel ? <SummaryRow label={t`Value`}>{sentLabel}</SummaryRow> : null}
                                    {permitExpiry ? (
                                        <SummaryRow label={t`Expiration`}>
                                            {permitExpiry === 'never'
                                                ? t`Never`
                                                : formatDate(dayjs(permitExpiry), 'datetime')}
                                        </SummaryRow>
                                    ) : null}
                                    {isErc20Approve ? (
                                        <SummaryRow label={t`Network Fee`}>
                                            {gasLoading || priceLoading ? (
                                                <Skeleton className="ml-auto h-[18px] w-[80px]" />
                                            ) : (
                                                (gasUsdLabel ?? '--')
                                            )}
                                        </SummaryRow>
                                    ) : null}
                                    {requestOrigin ? (
                                        <SummaryRow label={t`Domain`}>
                                            <span className="break-all">{requestOrigin}</span>
                                        </SummaryRow>
                                    ) : null}
                                    <SummaryRow label={t`Chain`}>
                                        <div className="flex items-center justify-end gap-1">
                                            <ChainIcon chainId={reviewChainId} size={13} className="shrink-0" />
                                            <span>{getChainName(reviewChainId)}</span>
                                        </div>
                                    </SummaryRow>
                                </div>
                                <Button
                                    type="button"
                                    variant="primary"
                                    rounded
                                    disabled={metaLoading}
                                    className="h-10 w-full font-bold"
                                    onClick={() => {
                                        void finishAccept();
                                    }}
                                >
                                    <Trans>Confirm</Trans>
                                </Button>
                            </>
                        ) : (
                            <>
                                <div className="flex w-full flex-col gap-3">
                                    <div className="flex h-10 items-center justify-between gap-2">
                                        <div className="flex min-w-0 items-center gap-1">
                                            {metaLoading ? (
                                                <>
                                                    <Skeleton className="size-9 shrink-0 rounded-full" />
                                                    <Skeleton className="h-6 w-16" />
                                                </>
                                            ) : (
                                                <>
                                                    <TokenIcon
                                                        size={36}
                                                        badgeSize={14}
                                                        chainId={chainId}
                                                        symbol={symbol}
                                                        className="shrink-0"
                                                    />
                                                    <span className="text-[20px] font-semibold leading-6 text-main">
                                                        {symbol}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                        {metaLoading ? (
                                            <Skeleton className="h-6 w-24" />
                                        ) : customUnlimited ? (
                                            <span className="text-[20px] font-semibold leading-5 text-second">
                                                <Trans>Unlimited</Trans>
                                            </span>
                                        ) : (
                                            <Input
                                                value={customInput}
                                                onChange={handleAmountChange}
                                                placeholder="0"
                                                inputMode="decimal"
                                                autoComplete="off"
                                                className={cn(
                                                    inputFieldClassName,
                                                    'placeholder:text-second/60 min-w-0 flex-1 border-none bg-transparent text-right text-[20px] font-semibold leading-6 text-main caret-highlight outline-none focus:border-none focus:outline-none',
                                                )}
                                            />
                                        )}
                                    </div>
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-small leading-6 text-second">
                                            <Trans>Unlimited Amount</Trans>
                                        </span>
                                        <Switch
                                            size="md"
                                            tone="none"
                                            aria-label={t`Unlimited Amount`}
                                            checked={customUnlimited}
                                            onChange={setCustomUnlimited}
                                            disabled={metaLoading}
                                            // `dark:data-[checked]:bg-primaryBottom` is inherited from the old
                                            // shadcn base -- tailwind-merge kept it because its modifier set
                                            // differs from `data-[checked]:bg-highlight`.
                                            className="relative cursor-pointer bg-[#B7B7B7]/50 data-[checked]:bg-highlight dark:data-[checked]:bg-primaryBottom"
                                            thumbClassName="pointer-events-none shadow-sm !size-[14px] group-data-[checked]:!translate-x-[26px] dark:bg-third"
                                        />
                                    </div>
                                </div>
                                <Button
                                    type="button"
                                    variant="primary"
                                    rounded
                                    disabled={saveDisabled}
                                    className="h-10 w-full font-bold"
                                    onClick={saveCustom}
                                >
                                    <Trans>Save</Trans>
                                </Button>
                            </>
                        )}
                    </div>
                </DialogOrDrawerContent>
            </DialogOrDrawer>
        );
    },
);
