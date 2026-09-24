import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import type { MiniAppIdentity, MiniAppRequestSummary } from '#/helpers/miniAppRpc.js';

interface RowProps {
    label: ReactNode;
    value?: string;
}

function Row({ label, value }: RowProps) {
    if (!value) return null;
    return (
        <div className="flex gap-3">
            <dt className="w-16 shrink-0 text-secondary">{label}</dt>
            <dd className="min-w-0 break-all">{value}</dd>
        </div>
    );
}

function Action({ method, summary }: { method: string; summary: MiniAppRequestSummary }) {
    switch (summary.kind) {
        case 'transaction':
            return summary.calls !== undefined ? (
                <Trans>Send {summary.calls} calls in one batch</Trans>
            ) : (
                <Trans>Send a transaction</Trans>
            );
        case 'message':
            return <Trans>Sign a message</Trans>;
        case 'typedData':
            return <Trans>Sign typed data</Trans>;
        case 'chain':
            return <Trans>Add a network</Trans>;
        case 'asset':
            return <Trans>Add a token</Trans>;
        default:
            return <Trans>Handle a {method} request</Trans>;
    }
}

function Details({ summary }: { summary: MiniAppRequestSummary }) {
    switch (summary.kind) {
        case 'transaction':
            return (
                <>
                    <Row label={<Trans>To</Trans>} value={summary.to} />
                    <Row label={<Trans>Value</Trans>} value={summary.value ? `${summary.value} ETH` : undefined} />
                    <Row label={<Trans>Data</Trans>} value={summary.data} />
                </>
            );
        case 'message':
            return <Row label={<Trans>Message</Trans>} value={summary.text} />;
        case 'typedData':
            return (
                <>
                    <Row label={<Trans>Type</Trans>} value={summary.primaryType} />
                    <Row label={<Trans>Domain</Trans>} value={summary.domainName} />
                </>
            );
        case 'chain':
            return (
                <>
                    <Row label={<Trans>Chain</Trans>} value={summary.chainName} />
                    <Row label={<Trans>Chain ID</Trans>} value={summary.chainId} />
                </>
            );
        case 'asset':
            return (
                <>
                    <Row label={<Trans>Token</Trans>} value={summary.symbol} />
                    <Row label={<Trans>Address</Trans>} value={summary.address} />
                </>
            );
        default:
            return null;
    }
}

interface Props {
    miniApp: MiniAppIdentity;
    method: string;
    summary: MiniAppRequestSummary;
}

/** Body of the confirmation dialog shown before a mini app's wallet request is forwarded. */
export const MiniAppRequestSummaryContent = memo(function MiniAppRequestSummaryContent({
    miniApp,
    method,
    summary,
}: Props) {
    return (
        <div className="flex flex-col gap-3 text-main">
            <p className="text-sm">
                <Trans>
                    <span className="font-bold">{miniApp.name}</span> ({miniApp.host}) wants your wallet to:
                </Trans>
            </p>
            <p className="font-bold">
                <Action method={method} summary={summary} />
            </p>
            <dl className="flex flex-col gap-1 rounded-lg bg-bg p-3 text-xs">
                <Row label={<Trans>Method</Trans>} value={method} />
                <Details summary={summary} />
            </dl>
            <p className="text-xs text-secondary">
                <Trans>Only continue if you trust this mini app.</Trans>
            </p>
        </div>
    );
});
