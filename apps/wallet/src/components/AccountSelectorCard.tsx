import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';

/** Localized display name of a sub-account. */
export function portfolioAccountLabel(account: PortfolioAccount): ReactNode {
    switch (account) {
        case 'tokens':
            return <Trans>Tokens Account</Trans>;
        case 'predictions':
            return <Trans>Predictions Account</Trans>;
        case 'perps':
            return <Trans>Perps Account</Trans>;
        case 'cards':
            return <Trans>Cards Account</Trans>;
    }
}

/**
 * White From/To card of the unified Transfer page (Figma 2290:3870): gray side label
 * and an accent account dropdown on top, caller-supplied content row in the middle
 * (token pill + amount input / chosen amount), right-aligned balance caption below.
 * Reads the ui-v2 tokens — mount inside a `.ui-v2` scope.
 */
export const AccountSelectorCard = memo(function AccountSelectorCard({
    label,
    account,
    onOpenPicker,
    caption,
    children,
    className,
}: {
    label: ReactNode;
    /** null renders the "Choose Account" placeholder until a destination is picked. */
    account: PortfolioAccount | null;
    onOpenPicker: () => void;
    /** e.g. "Available: 1.23 ETH" on From, "Balance: -" on an empty To. */
    caption?: ReactNode;
    children?: ReactNode;
    className?: string;
}) {
    return (
        <section
            className={cn(
                'rounded-2xl bg-ui-v2-surface-base p-4 shadow-accountCardShadowLight dark:shadow-accountCardShadowDark',
                className,
            )}
        >
            <div className="flex items-center justify-between gap-2">
                <span className="text-sm leading-5 text-ui-v2-text-tertiary">{label}</span>
                <button
                    type="button"
                    className="flex min-w-0 cursor-pointer items-center gap-1 rounded-md text-sm font-semibold leading-5 text-ui-v2-action-primary duration-100 hover:opacity-80"
                    onClick={onOpenPicker}
                >
                    <span className="truncate">
                        {account ? portfolioAccountLabel(account) : <Trans>Choose Account</Trans>}
                    </span>
                    <ChevronDownIcon width={14} height={14} className="shrink-0" />
                </button>
            </div>
            {children ? <div className="mt-3">{children}</div> : null}
            {caption ? (
                <div className="mt-2 text-right text-xs leading-4 text-ui-v2-text-tertiary">{caption}</div>
            ) : null}
        </section>
    );
});
