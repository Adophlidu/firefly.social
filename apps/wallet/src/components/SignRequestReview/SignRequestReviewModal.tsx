import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { WarningTriangleIcon } from '@dimensiondev/icons/WarningTriangleIcon';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { classNames } from '@dimensiondev/utils/classNames';
import { delay } from '@dimensiondev/utils/delay';
import { UserRejectionError } from '@dimensiondev/utils/error';
import { isRunningInIframe } from '@dimensiondev/utils/isRunningInIframe';
import { getChainName } from '@dimensiondev/web3/chains/getChainName';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { type ReactNode, useCallback, useState } from 'react';
import { createCallable } from 'react-call';

import { Button } from '#/components/Button.js';
import { ChainIcon } from '#/components/ChainIcon.js';
import {
    DialogOrDrawer,
    DialogOrDrawerContent,
    DialogOrDrawerHeader,
    DialogOrDrawerTitle,
} from '#/components/DialogOrDrawer.js';
import { isPinCodeSkipActive } from '#/helpers/pinCodeSkipScope.js';
import {
    resolveSignRequestOrigin,
    shortenAddress,
    type SignRequestSummary,
    type SolanaTransactionSummary,
} from '#/helpers/signRequestSummary.js';

export interface SignRequestReviewModalProps {
    hide?: boolean;
    summary: SignRequestSummary;
    requestOrigin?: string | null;
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex w-full items-start justify-between gap-3">
            <span className="shrink-0 text-[13px] leading-[18px] text-second">{label}</span>
            <div className="min-w-0 break-all text-right text-[13px] font-medium leading-[18px] text-main">
                {children}
            </div>
        </div>
    );
}

function CopyableAddress({ address }: { address: string }) {
    const [copied, setCopied] = useState(false);
    const handleCopy = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(address);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // Clipboard access can be denied inside the iframe; the full address is in the tooltip.
        }
    }, [address]);

    return (
        <span className="inline-flex items-center gap-1" title={address}>
            <span>{shortenAddress(address)}</span>
            <button
                type="button"
                className="flex size-4 shrink-0 items-center justify-center text-second"
                onClick={() => {
                    void handleCopy();
                }}
                aria-label={t`Copy address`}
            >
                {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
            </button>
        </span>
    );
}

function Monospace({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <pre
            className={classNames(
                'max-h-[200px] w-full overflow-auto whitespace-pre-wrap break-all rounded-xl bg-lightBg p-3 text-left font-mono text-[12px] leading-[16px] text-main',
                className,
            )}
        >
            {children}
        </pre>
    );
}

function RawDetails({ label, children }: { label: string; children: ReactNode }) {
    return (
        <details className="group w-full">
            <summary className="flex cursor-pointer list-none items-center gap-1 text-[13px] leading-[18px] text-second">
                <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" aria-hidden />
                {label}
            </summary>
            <div className="mt-2">{children}</div>
        </details>
    );
}

function SolanaPrograms({ summary }: { summary: SolanaTransactionSummary }) {
    return (
        <div className="flex flex-col items-end gap-1">
            {summary.programs.map((program) => (
                <span key={program.address} title={program.address}>
                    {program.name ? `${program.name} (${shortenAddress(program.address)})` : program.address}
                </span>
            ))}
        </div>
    );
}

function summaryTitle(summary: SignRequestSummary): string {
    switch (summary.kind) {
        case 'personalSign':
        case 'solanaMessage':
            return t`Review signature request`;
        case 'typedData':
            return t`Review typed data request`;
        case 'evmTransaction':
        case 'solanaTransaction':
            return t`Review transaction`;
        default:
            return t`Review request`;
    }
}

function SummaryBody({ summary }: { summary: SignRequestSummary }) {
    switch (summary.kind) {
        case 'personalSign':
        case 'solanaMessage':
            return (
                <>
                    <SummaryRow label={t`Message`}>
                        <span className="text-second">{summary.isHex ? t`Hex data` : t`Text`}</span>
                    </SummaryRow>
                    <Monospace>{summary.text}</Monospace>
                </>
            );
        case 'typedData':
            return (
                <>
                    <SummaryRow label={t`Type`}>{summary.primaryType}</SummaryRow>
                    {summary.domainName ? <SummaryRow label={t`Domain name`}>{summary.domainName}</SummaryRow> : null}
                    {summary.domainChainId ? (
                        <SummaryRow label={t`Domain chain ID`}>{summary.domainChainId}</SummaryRow>
                    ) : null}
                    {summary.verifyingContract ? (
                        <SummaryRow label={t`Verifying contract`}>
                            <CopyableAddress address={summary.verifyingContract} />
                        </SummaryRow>
                    ) : null}
                    {summary.fields.length ? (
                        <div className="flex w-full flex-col gap-1 rounded-xl bg-lightBg p-3">
                            {summary.fields.map((field) => (
                                <div key={field.key} className="flex items-start justify-between gap-3">
                                    <span className="shrink-0 font-mono text-[12px] leading-[16px] text-second">
                                        {field.key}
                                    </span>
                                    <span className="min-w-0 break-all text-right font-mono text-[12px] leading-[16px] text-main">
                                        {field.value}
                                    </span>
                                </div>
                            ))}
                        </div>
                    ) : null}
                    <RawDetails label={t`Raw data`}>
                        <Monospace>{summary.raw}</Monospace>
                    </RawDetails>
                </>
            );
        case 'evmTransaction':
            return (
                <>
                    <SummaryRow label={t`To`}>
                        {summary.to ? <CopyableAddress address={summary.to} /> : t`Contract deployment`}
                    </SummaryRow>
                    <SummaryRow label={t`Amount`}>{summary.valueLabel}</SummaryRow>
                    <SummaryRow label={t`Chain`}>
                        <div className="flex items-center justify-end gap-1">
                            <ChainIcon chainId={summary.chainId} size={13} className="shrink-0" />
                            <span>{summary.chainName}</span>
                        </div>
                    </SummaryRow>
                    {summary.selector ? (
                        <SummaryRow label={t`Function`}>
                            <span className="font-mono">{summary.selector}</span>
                        </SummaryRow>
                    ) : null}
                    <SummaryRow label={t`Data`}>
                        {summary.dataPreview ? (
                            <span className="font-mono">
                                {summary.dataPreview} ({summary.dataByteLength} bytes)
                            </span>
                        ) : (
                            t`None`
                        )}
                    </SummaryRow>
                    {summary.rawData ? (
                        <RawDetails label={t`Raw data`}>
                            <Monospace>{summary.rawData}</Monospace>
                        </RawDetails>
                    ) : null}
                </>
            );
        case 'solanaTransaction':
            return (
                <>
                    <SummaryRow label={t`Instructions`}>{summary.instructionCount}</SummaryRow>
                    <SummaryRow label={t`Programs`}>
                        {summary.programs.length ? <SolanaPrograms summary={summary} /> : t`None`}
                    </SummaryRow>
                    {summary.feePayer ? (
                        <SummaryRow label={t`Fee payer`}>
                            <CopyableAddress address={summary.feePayer} />
                        </SummaryRow>
                    ) : null}
                    {summary.rawBase64 ? (
                        <RawDetails label={t`Raw data`}>
                            <Monospace>{summary.rawBase64}</Monospace>
                        </RawDetails>
                    ) : null}
                </>
            );
        default:
            return null;
    }
}

export const SignRequestReviewModal = createCallable<SignRequestReviewModalProps, boolean>(
    function SignRequestReviewModalComponent({ call, hide, summary, requestOrigin }) {
        const [open, setOpen] = useState(true);
        const origin = resolveSignRequestOrigin(requestOrigin);
        const title = summaryTitle(summary);

        const finish = useCallback(
            async (accepted: boolean) => {
                setOpen(false);
                await delay(300);
                call.end(accepted);
            },
            [call],
        );

        return (
            <DialogOrDrawer
                open={hide ?? open}
                onClose={() => {
                    void finish(false);
                }}
            >
                <DialogOrDrawerContent
                    className="z-[999999998] !m-0 max-h-[90vh] w-full max-w-md overflow-y-auto"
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
                            <button
                                type="button"
                                className="flex size-6 shrink-0 items-center justify-center text-main"
                                onClick={() => {
                                    void finish(false);
                                }}
                                aria-label={t`Close`}
                            >
                                <CloseIcon className="size-[15px]" />
                            </button>
                        </div>

                        <div className="flex w-full flex-col gap-3 rounded-2xl border border-secondaryLine p-3">
                            <SummaryRow label={t`Requested by`}>{origin.label}</SummaryRow>
                            {summary.kind === 'personalSign' || summary.kind === 'typedData' ? (
                                <SummaryRow label={t`Chain`}>
                                    <div className="flex items-center justify-end gap-1">
                                        <ChainIcon chainId={summary.chainId} size={13} className="shrink-0" />
                                        <span>{getChainName(summary.chainId)}</span>
                                    </div>
                                </SummaryRow>
                            ) : null}
                            <SummaryBody summary={summary} />
                        </div>

                        {origin.isFirstParty ? null : (
                            <div className="flex items-start gap-2 rounded-2xl border border-current p-3 text-left text-[13px] font-medium leading-5 text-warn">
                                <WarningTriangleIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                                <span>
                                    <Trans>
                                        This request does not come from Firefly. Only continue if you trust this site
                                        and understand what you are signing.
                                    </Trans>
                                </span>
                            </div>
                        )}

                        <div className="flex w-full gap-3">
                            <Button
                                type="button"
                                variant="secondary"
                                rounded
                                className="h-10 flex-1 font-bold"
                                onClick={() => {
                                    void finish(false);
                                }}
                            >
                                <Trans>Cancel</Trans>
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                rounded
                                className="h-10 flex-1 font-bold"
                                onClick={() => {
                                    void finish(true);
                                }}
                            >
                                <Trans>Continue</Trans>
                            </Button>
                        </div>
                    </div>
                </DialogOrDrawerContent>
            </DialogOrDrawer>
        );
    },
);

/**
 * Shows the request details and resolves once the user continues; throws a
 * `UserRejectionError` when they cancel. Skipped only inside a PIN skip scope
 * (trusted in-app flows such as perps orders, swaps and deposits, which have
 * their own confirmation UI); a scope never applies while a host request is
 * in flight, so every request from the host page is reviewed before the PIN.
 */
export async function reviewSignRequest(summary: SignRequestSummary, requestOrigin?: string | null): Promise<void> {
    if (isPinCodeSkipActive()) return;

    // Host-initiated Solana and sign-message requests arrive while the wallet
    // iframe may be hidden; open it first, as the PIN prompt does.
    if (isRunningInIframe()) {
        await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_OPEN, {});
    }

    const accepted = await SignRequestReviewModal.call({ summary, requestOrigin });
    if (!accepted) throw new UserRejectionError('User rejected the request');
}
