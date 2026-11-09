import { useCopyText } from '@dimensiondev/hooks/useCopyText';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatTokenAddress } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { portfolioAccountLabel } from '#/components/AccountSelectorCard.js';
import { Button } from '#/components/Button.js';
import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';

/**
 * The detail block under a deposit QR (Figma 2930:3010): the deposit address
 * with its copy action, which sub-account the funds land in, the minimum
 * deposit and the CEX warning banner. Reads the ui-v2 tokens — mount inside a
 * `.ui-v2` scope.
 */
export const DepositAddressBlock = memo(function DepositAddressBlock({ address }: { address: string | null }) {
    const [copied, handleCopy] = useCopyText(address ?? '');
    return (
        <div className="flex w-full flex-col gap-2 border-b border-ui-v2-border-subtle py-2">
            <p className="text-small font-medium leading-4 text-ui-v2-text-tertiary">
                <Trans>Deposit address</Trans>
            </p>
            <div className="flex w-full items-start gap-2">
                {address ? (
                    <p className="min-w-0 flex-1 break-all font-mono text-lg font-semibold leading-[26px] text-ui-v2-text-primary">
                        {address}
                    </p>
                ) : (
                    <div className="flex h-[26px] flex-1 items-center">
                        <LoadingIcon className="size-4 text-ui-v2-text-secondary" />
                    </div>
                )}
                <button
                    type="button"
                    aria-label={copied ? t`Copied` : t`Copy address`}
                    className={cn(
                        'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full',
                        'bg-ui-v2-surface-elevated duration-100 hover:opacity-80',
                        copied ? 'text-ui-v2-text-success' : 'text-ui-v2-text-primary',
                    )}
                    onClick={() => handleCopy()}
                >
                    {copied ? (
                        <CheckIcon width={20} height={20} aria-hidden />
                    ) : (
                        <CopyIcon width={20} height={20} aria-hidden />
                    )}
                </button>
            </div>
        </div>
    );
});

/** The deposit address could not be loaded: an error and a retry instead of an eternal spinner (FW-8270). */
export const DepositAddressError = memo(function DepositAddressError({ onRetry }: { onRetry: () => void }) {
    return (
        <div className="flex w-full flex-col items-center gap-3 py-10 text-center">
            <AlertCircleIcon width={32} height={32} className="text-ui-v2-text-tertiary" aria-hidden />
            <p className="text-sm leading-5 text-ui-v2-text-secondary">
                <Trans>Couldn't load the deposit address.</Trans>
            </p>
            <Button variant="secondary" size="sm" onClick={onRetry}>
                <Trans>Retry</Trans>
            </Button>
        </div>
    );
});

export const DepositAccountRow = memo(function DepositAccountRow({ account }: { account: PortfolioAccount }) {
    return (
        <div className="flex w-full items-center justify-between gap-3 py-2">
            <span className="text-base font-semibold leading-6 text-ui-v2-text-secondary">
                <Trans>Deposit Account</Trans>
            </span>
            <span className="min-w-0 truncate font-mono text-small font-medium leading-4 text-ui-v2-text-tertiary">
                {portfolioAccountLabel(account)}
            </span>
        </div>
    );
});

export const DepositMinRow = memo(function DepositMinRow({ usd }: { usd: number }) {
    return (
        <div className="flex w-full items-center justify-between gap-3 py-2">
            <span className="text-base font-semibold leading-6 text-ui-v2-text-secondary">
                <Trans>Min</Trans>
            </span>
            <span className="font-mono text-small font-medium leading-4 text-ui-v2-text-tertiary">${usd}</span>
        </div>
    );
});

export const DepositWarningBanner = memo(function DepositWarningBanner() {
    return (
        <div className="mt-2 flex w-full items-start gap-2 rounded-xl bg-[#f28f251f] p-2 text-[#f28f25]">
            <AlertCircleIcon width={16} height={16} className="mt-0.5 shrink-0" aria-hidden />
            <p className="min-w-0 text-small leading-4">
                <Trans>
                    Please avoid direct deposit from <span className="font-semibold">exchanges</span>. For a safer
                    deposit, transfer from your personal wallet instead.
                </Trans>
            </p>
        </div>
    );
});

export const TokenContractRow = memo(function TokenContractRow({ address }: { address: string }) {
    return (
        <div className="flex w-full items-center justify-between gap-3 py-2">
            <span className="text-base font-semibold leading-6 text-ui-v2-text-secondary">
                <Trans>Token Contract</Trans>
            </span>
            <span className="min-w-0 truncate text-sm font-medium leading-5 text-ui-v2-text-tertiary">
                {formatTokenAddress(address)}
            </span>
        </div>
    );
});
