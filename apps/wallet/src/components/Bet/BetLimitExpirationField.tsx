import { useLingui } from '@lingui/react';
import { Trans } from '@lingui/react/macro';
import { Check, ChevronDown } from 'lucide-react';
import { memo, type ReactNode, useEffect, useMemo, useState } from 'react';

import { DialogOrDrawer, DialogOrDrawerContent, DialogOrDrawerTitle } from '#/components/DialogOrDrawer.js';
import { Tooltip, TooltipContent, TooltipTrigger } from '#/components/ui/tooltip.js';
import {
    BET_LIMIT_EXPIRATION_RULES,
    BetLimitExpirationRule,
    formatExpirationEtDate,
    nextMidnightEtUnixSeconds,
    PENDING_BACKEND_EXPIRATION_RULES,
} from '#/helpers/polymarketExpiration.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { cn } from '#/lib/utils.js';

/**
 * Keep the shown DAY_ET date honest past ET midnight. `refresh` is called when the
 * sheet opens so the displayed date is computed from the same fresh clock the
 * click-time order computation uses (FW-8105 review: stale-display vs sent value).
 */
function useExpirationNow() {
    const [nowMs, setNowMs] = useState(() => Date.now());
    useEffect(() => {
        const id = setInterval(() => setNowMs(Date.now()), 30_000);
        return () => clearInterval(id);
    }, []);
    const refresh = () => setNowMs(Date.now());
    return { nowMs, refresh };
}

function ruleTitle(rule: BetLimitExpirationRule) {
    switch (rule) {
        case BetLimitExpirationRule.GTC:
            return <Trans>Good Till Canceled</Trans>;
        case BetLimitExpirationRule.IOC:
            return <Trans>Immediate or Cancel</Trans>;
        case BetLimitExpirationRule.DAY_ET:
            return <Trans>12AM ET</Trans>;
    }
}

function ruleDescription(rule: BetLimitExpirationRule) {
    switch (rule) {
        case BetLimitExpirationRule.GTC:
            return <Trans>Order remains open until filled or canceled.</Trans>;
        case BetLimitExpirationRule.IOC:
            return <Trans>Fill immediately; any unfilled amount is canceled.</Trans>;
        case BetLimitExpirationRule.DAY_ET:
            return <Trans>Order expires at the next 12:00 AM ET.</Trans>;
    }
}

export interface BetLimitExpirationFieldProps {
    value: BetLimitExpirationRule;
    onChange: (rule: BetLimitExpirationRule) => void;
    proxyWalletAddress: string;
    /** Per-rule disable reasons (tooltip content); empty today, reserved for per-market restrictions. */
    disabledOptions?: Partial<Record<BetLimitExpirationRule, ReactNode>>;
}

export const BetLimitExpirationField = memo(function BetLimitExpirationField({
    value,
    onChange,
    proxyWalletAddress,
    disabledOptions,
}: BetLimitExpirationFieldProps) {
    const { i18n } = useLingui();
    const [open, setOpen] = useState(false);
    const { nowMs, refresh } = useExpirationNow();

    const dayEtDate = useMemo(() => nextMidnightEtUnixSeconds(nowMs), [nowMs]);
    const dayEtDateText = dayEtDate === null ? null : formatExpirationEtDate(dayEtDate, i18n.locale);

    return (
        <div className="flex w-full flex-col px-4">
            <button
                type="button"
                className="flex min-h-[48px] w-full items-center justify-between"
                onClick={() => {
                    captureWalletTelemetryEvent(WalletTelemetryEventId.BETS_LIMIT_EXPIRATION_CLICK, {
                        proxy_wallet_address: proxyWalletAddress,
                    });
                    refresh();
                    setOpen(true);
                }}
            >
                <span className="text-base font-semibold leading-6 text-main">
                    <Trans>Expiration</Trans>
                </span>
                <span className="flex items-center gap-1 text-sm font-medium leading-5 text-main">
                    {ruleTitle(value)}
                    <ChevronDown className="size-4" />
                </span>
            </button>
            {value === BetLimitExpirationRule.DAY_ET && dayEtDateText !== null ? (
                <div className="pt-1 text-[13px] leading-[18px] text-second">
                    <Trans>Expires {dayEtDateText} ET</Trans>
                </div>
            ) : null}

            <DialogOrDrawer open={open} onOpenChange={setOpen}>
                <DialogOrDrawerContent>
                    <div className="w-full space-y-6 pt-6">
                        <DialogOrDrawerTitle className="text-xl font-semibold leading-6 text-main">
                            <Trans>Expiration</Trans>
                        </DialogOrDrawerTitle>
                        {BET_LIMIT_EXPIRATION_RULES.map((rule) => {
                            // Backend rejects IOC until its whitelist accepts FAK (FW-8119) —
                            // gray it out per the spec's unsupported-rule state. A per-market
                            // reason from `disabledOptions` wins over the generic one.
                            const pendingBackendReason = PENDING_BACKEND_EXPIRATION_RULES.has(rule) ? (
                                <Trans>Currently unavailable</Trans>
                            ) : undefined;
                            const disabledReason = disabledOptions?.[rule] ?? pendingBackendReason;
                            const isSelected = rule === value;
                            const optionBody = (
                                <div className="flex min-h-[68px] w-full items-center justify-between gap-3">
                                    <div className="flex min-w-0 flex-col text-left">
                                        <div className="text-base font-semibold leading-6 text-main">
                                            {ruleTitle(rule)}
                                        </div>
                                        <div className="text-sm font-medium leading-5 text-second">
                                            {ruleDescription(rule)}
                                        </div>
                                        {rule === BetLimitExpirationRule.DAY_ET && dayEtDateText !== null ? (
                                            <div className="text-sm font-medium leading-5 text-second">
                                                <Trans>Expires {dayEtDateText} ET</Trans>
                                            </div>
                                        ) : null}
                                    </div>
                                    <span
                                        className={cn(
                                            'flex size-6 shrink-0 items-center justify-center rounded-full border',
                                            isSelected
                                                ? 'border-transparent bg-main text-primaryBottom'
                                                : // Design spec stroke #CBD1D7 — no matching wallet line token.
                                                  'border-[#cbd1d7] text-transparent',
                                        )}
                                    >
                                        <Check className="size-4" />
                                    </span>
                                </div>
                            );

                            if (disabledReason) {
                                return (
                                    <Tooltip key={rule}>
                                        <TooltipTrigger asChild>
                                            {/* span: disabled buttons swallow hover events */}
                                            <span className="block w-full cursor-not-allowed opacity-40">
                                                {optionBody}
                                            </span>
                                        </TooltipTrigger>
                                        <TooltipContent>{disabledReason}</TooltipContent>
                                    </Tooltip>
                                );
                            }

                            return (
                                <button
                                    key={rule}
                                    type="button"
                                    className="w-full"
                                    onClick={() => {
                                        onChange(rule);
                                        setOpen(false);
                                    }}
                                >
                                    {optionBody}
                                </button>
                            );
                        })}
                    </div>
                </DialogOrDrawerContent>
            </DialogOrDrawer>
        </div>
    );
});
