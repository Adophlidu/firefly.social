'use client';

import '#/Highlight.css';

import { CHAIN_ICON_BASE_URL } from '@dimensiondev/constants/static';
import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { CubeIcon } from '@dimensiondev/icons/CubeIcon';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useEffect, useMemo, useState } from 'react';

import { CopyTextButton } from '#/CopyTextButton.js';
import { type HighlightNode, highlightSourceTree } from '#/highlightCommand.js';
import { IconButton } from '#/IconButton.js';
import { LoadingIcon } from '#/LoadingIcon.js';
import {
    applyWalletRisk,
    applyWalletToken,
    type WalletApprovalView,
    type WalletRiskRequest,
    type WalletTokenInfo,
    type WalletTokenRequest,
} from '#/walletApproval.js';

interface WalletToolResultProps {
    view: WalletApprovalView;
    children?: ReactNode;
    loading?: boolean;
    resolveToken?: (request: WalletTokenRequest) => Promise<WalletTokenInfo | null>;
    resolveRisk?: (request: WalletRiskRequest) => Promise<string[] | null>;
}

interface WalletToolResultStatusProps {
    denied: boolean;
    label: string;
}

function isAmountRow(label: string): boolean {
    return label === 'Value' || label === 'Amount';
}

function isFullAddressRow(label: string): boolean {
    return label === t`Spender` || label === t`Recipient`;
}

function isChainRow(label: string): boolean {
    return label === 'Chain';
}

function showEthereumMark(label: string, value: string): boolean {
    if (!isChainRow(label)) return false;
    const lower = value.toLowerCase();
    return lower !== 'evm' && !lower.includes('solana');
}

function renderHighlightNodes(nodes: readonly HighlightNode[]): ReactNode {
    return nodes.map((node, index) => {
        if (node.type === 'text') return node.value;
        return (
            <span key={index} className={node.className}>
                {renderHighlightNodes(node.children)}
            </span>
        );
    });
}

function JsonPayload({ source }: { source: string }) {
    const highlighted = useMemo(() => highlightSourceTree(source, 'json'), [source]);

    return (
        <div className="border-line border-b px-3 py-2.5 dark:border-b-0">
            <div className="bg-primaryBottom overflow-hidden rounded-xl">
                <div className="border-line flex items-center justify-between gap-2 border-b px-2.5 py-1.5">
                    <span className="text-second text-xs font-medium">
                        <Trans>JSON</Trans>
                    </span>
                    <CopyTextButton
                        text={source}
                        className="text-second shrink-0"
                        tooltipProps={{ appendTo: () => document.body }}
                    />
                </div>
                <pre className="max-h-48 overflow-y-auto whitespace-pre px-2.5 py-2 text-xs leading-5">
                    <code>{renderHighlightNodes(highlighted)}</code>
                </pre>
            </div>
        </div>
    );
}

function WarningList({ warnings }: { warnings: readonly string[] }) {
    const [dismissed, setDismissed] = useState<ReadonlySet<string>>(() => new Set());
    const visible = warnings.filter((warning) => !dismissed.has(warning));
    if (visible.length === 0) return null;

    return (
        <div className="border-line flex flex-col gap-1.5 border-b px-3 py-2 dark:border-b-0">
            {visible.map((warning) => (
                <div
                    key={warning}
                    className="bg-warn/15 text-warn relative rounded-xl py-2 pl-3 pr-7 text-xs leading-4"
                >
                    <p>{warning}</p>
                    <IconButton
                        icon={CloseIcon}
                        label={t`Close`}
                        size="sm"
                        className="absolute right-0.5 top-0.5"
                        onClick={() => {
                            setDismissed((current) => new Set(current).add(warning));
                        }}
                    />
                </div>
            ))}
        </div>
    );
}

function useEnrichedView(
    view: WalletApprovalView,
    resolveToken?: (request: WalletTokenRequest) => Promise<WalletTokenInfo | null>,
    resolveRisk?: (request: WalletRiskRequest) => Promise<string[] | null>,
): { view: WalletApprovalView; loading: boolean } {
    const tokenAddress = view.token?.address;
    const chainId = view.chainId;
    const kind = view.kind;
    const fetchToken = Boolean(view.needsToken && resolveToken && tokenAddress);
    const fetchRisk = Boolean(view.needsRisk && resolveRisk);

    const [token, setToken] = useState<WalletTokenInfo | null>(null);
    const [riskWarnings, setRiskWarnings] = useState<string[] | null>(null);
    const [tokenLoading, setTokenLoading] = useState(fetchToken);
    const [riskLoading, setRiskLoading] = useState(fetchRisk);

    useEffect(() => {
        if (!fetchToken || !tokenAddress || !resolveToken) {
            setTokenLoading(false);
            return;
        }
        let cancelled = false;
        setToken(null);
        setTokenLoading(true);
        void resolveToken({ chainId, address: tokenAddress })
            .then((result) => {
                if (!cancelled) setToken(result);
            })
            .catch(() => {
                if (!cancelled) setToken(null);
            })
            .finally(() => {
                if (!cancelled) setTokenLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [fetchToken, tokenAddress, chainId, resolveToken]);

    useEffect(() => {
        if (!fetchRisk || !resolveRisk) {
            setRiskLoading(false);
            return;
        }
        let cancelled = false;
        setRiskWarnings(null);
        setRiskLoading(true);
        void resolveRisk({ chainId, address: tokenAddress, kind })
            .then((result) => {
                if (!cancelled) setRiskWarnings(result);
            })
            .catch(() => {
                if (!cancelled) setRiskWarnings(null);
            })
            .finally(() => {
                if (!cancelled) setRiskLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [fetchRisk, chainId, tokenAddress, kind, resolveRisk]);

    let enriched = view;
    if (token) enriched = applyWalletToken(enriched, token);
    if (riskWarnings) enriched = applyWalletRisk(enriched, riskWarnings);

    return { view: enriched, loading: tokenLoading || riskLoading };
}

export const WalletToolResultStatus = memo(function WalletToolResultStatus({
    denied,
    label,
}: WalletToolResultStatusProps) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold',
                denied ? 'bg-danger text-primaryBottom' : 'bg-primaryBottom text-main',
            )}
        >
            {denied ? (
                <CloseIcon width={12} height={12} className="shrink-0" />
            ) : (
                <CheckIcon width={12} height={12} className="shrink-0" />
            )}
            {label}
        </span>
    );
});

function TokenMark({ token }: { token: WalletTokenInfo }) {
    const resource = useResourceFallback([token.logoUrl]);
    const letter = (token.symbol || token.name || '?').slice(0, 1);

    return (
        <span className="relative size-10 overflow-hidden rounded-full">
            {!resource.failed && resource.src ? (
                // Token logos come from stamp.firefly.land, not the Next image allowlist.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={resource.src}
                    alt=""
                    className="size-full object-cover"
                    onError={resource.onError}
                    onLoad={resource.onLoad}
                />
            ) : (
                <span className="bg-main text-primaryBottom flex size-full items-center justify-center text-sm font-semibold">
                    {letter}
                </span>
            )}
        </span>
    );
}

function TokenAmountHero({ view }: { view: WalletApprovalView }) {
    const token = view.token;
    const amount = view.amount;
    return (
        <div className="border-line flex flex-col items-center gap-2 border-b p-3 text-center dark:border-b-0">
            {token ? <TokenMark token={token} /> : null}
            {amount ? (
                <p className="text-main text-xl font-semibold tracking-tight">
                    {amount.formatted} {amount.symbol}
                </p>
            ) : null}
            {token?.name && token.named ? <p className="text-second text-xs">{token.name}</p> : null}
        </div>
    );
}

function DeployHero({ bytecodeBytes }: { bytecodeBytes?: number }) {
    return (
        <div className="border-line flex flex-col items-center gap-1.5 border-b p-3 text-center dark:border-b-0">
            <CubeIcon width={32} height={32} className="text-main" />
            <p className="text-main text-sm font-semibold">
                <Trans>Deploy contract</Trans>
            </p>
            {bytecodeBytes !== undefined ? (
                <p className="text-second text-xs">
                    <Trans>{bytecodeBytes} bytes</Trans>
                </p>
            ) : null}
        </div>
    );
}

function LoadingBody({ token, risk }: { token: boolean; risk: boolean }) {
    return (
        <div className="flex flex-col items-center justify-center gap-2 px-3 py-8" role="status" aria-live="polite">
            <LoadingIcon size="md" />
            <p className="text-second text-xs">
                {token ? (
                    <Trans>Loading token details</Trans>
                ) : risk ? (
                    <Trans>Checking risk</Trans>
                ) : (
                    <Trans>Loading</Trans>
                )}
            </p>
        </div>
    );
}

/**
 * Compact card for a Firefly wallet HITL call: sign message, EIP-712
 * typed data, sign transaction, or send transaction. Approve / Deny
 * (or a settled answer chip) go in children.
 */
export const WalletToolResult = memo(function WalletToolResult({
    view,
    children,
    loading = false,
    resolveToken,
    resolveRisk,
}: WalletToolResultProps) {
    const enriched = useEnrichedView(view, resolveToken, resolveRisk);
    const display = enriched.view;
    const busy = loading || enriched.loading;
    const amount = display.rows.find((row) => isAmountRow(row.label));
    const tokenKind = display.kind === 'erc20-approve' || display.kind === 'erc20-transfer';
    const detailRows = display.rows.filter((row) => {
        if (isAmountRow(row.label)) return false;
        if (display.kind === 'deploy' && row.label === 'Bytecode') return false;
        return true;
    });
    const loadingToken = Boolean(display.needsToken && (loading || enriched.loading));
    const loadingRisk = Boolean(display.needsRisk && (loading || enriched.loading) && !loadingToken);

    return (
        <div
            className="border-secondaryLine bg-lightBg w-full max-w-80 overflow-hidden rounded-2xl border"
            aria-busy={busy}
        >
            {busy ? (
                <LoadingBody token={loadingToken} risk={loadingRisk} />
            ) : (
                <>
                    <WarningList warnings={display.warnings} />
                    {tokenKind ? (
                        <TokenAmountHero view={display} />
                    ) : display.kind === 'deploy' ? (
                        <DeployHero bytecodeBytes={display.bytecodeBytes} />
                    ) : amount ? (
                        <div className="border-line border-b p-3 text-center dark:border-b-0">
                            <p className="text-main text-xl font-semibold tracking-tight">{amount.value}</p>
                        </div>
                    ) : !display.payload ? (
                        <p className="border-line text-main border-b px-3 py-2.5 text-sm leading-5 dark:border-b-0">
                            {display.headline}
                        </p>
                    ) : null}
                    {display.payload ? (
                        display.kind === 'typed-data' ? (
                            <JsonPayload source={display.payload} />
                        ) : (
                            <div className="border-line border-b px-3 py-2.5 dark:border-b-0">
                                <p className="bg-primaryBottom text-main max-h-24 overflow-y-auto whitespace-pre-wrap break-words rounded-xl px-2.5 py-2 text-sm leading-5">
                                    {display.payload}
                                </p>
                            </div>
                        )
                    ) : null}
                    {detailRows.length > 0 ? (
                        <dl className="divide-line divide-y dark:divide-y-0">
                            {detailRows.map((row) => (
                                <div key={row.label} className="flex items-center justify-between gap-3 px-3 py-2">
                                    <dt className="text-second shrink-0 text-xs">{row.label}</dt>
                                    <dd
                                        className="text-main flex min-w-0 items-center justify-end gap-1 text-right text-xs font-medium"
                                        title={row.value}
                                    >
                                        {showEthereumMark(row.label, row.value) ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={`${CHAIN_ICON_BASE_URL}/ethereum.png`}
                                                className="size-3.5 shrink-0 rounded-full"
                                                width={14}
                                                height={14}
                                                alt="Ethereum"
                                            />
                                        ) : null}
                                        <span
                                            className={isFullAddressRow(row.label) ? 'break-all font-mono' : 'truncate'}
                                        >
                                            {row.value}
                                        </span>
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    ) : null}
                </>
            )}
            {children ? <div className="border-line border-t p-3 dark:border-t-0">{children}</div> : null}
        </div>
    );
});
