'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { formatPerpsFunding, formatPerpsPercent, formatPerpsUsd } from '@dimensiondev/perps-core/utils';
import type { PerpsAddress } from '@dimensiondev/perps-react';
import { PopoverAnchor, PopoverContent, PopoverRoot, PopoverTrigger } from '@dimensiondev/ui/Popover';
import { ResponsiveModal } from '@dimensiondev/ui/ResponsiveModal';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import BigNumber from 'bignumber.js';
import { memo, type ReactNode, useState } from 'react';

import { usePerpsFundingDetails } from '#/components/Perps/hooks/usePerpsFundingDetails.js';
import { formatPerpsFundingPaymentUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { dynamic } from '#/esm/dynamic.js';
import {
    getPerpsFundingPayer,
    type PerpsFundingPayer,
    toPerpsFundingApr,
    toPerpsFundingVenueName,
} from '#/helpers/perps/perpsFunding.js';

// Same lazy recharts split as the Takes market card: the chart loads only when the panel opens.
const SimplePriceChart = dynamic(
    () => import('#/components/PriceChart/SimplePriceChart.js').then((m) => m.SimplePriceChart),
    { ssr: false },
);

interface DetailsProps {
    /** Raw Hyperliquid coin: `BTC`, `xyz:NVDA`. */
    coin: string;
    /** The current hourly rate from the live asset context. */
    funding?: string;
    countdown: string;
    address?: PerpsAddress;
}

function rateClassName(rate: BigNumber.Value | undefined) {
    const value = new BigNumber(rate ?? '');
    if (!value.isFinite() || value.isZero()) return undefined;
    return value.isPositive() ? 'text-success' : 'text-fail';
}

function formatApr(hourlyRate: BigNumber.Value | undefined) {
    const apr = toPerpsFundingApr(hourlyRate);
    return apr ? formatPerpsPercent(apr.multipliedBy(100), { signed: true }) : '--';
}

function PayerText({ payer }: { payer?: PerpsFundingPayer }) {
    switch (payer) {
        case 'longs':
            return <Trans>Longs pay shorts</Trans>;
        case 'shorts':
            return <Trans>Shorts pay longs</Trans>;
        case 'none':
            return <Trans>Nobody pays this hour</Trans>;
        default:
            return null;
    }
}

function VenueLabel({ venue, intervalHours }: { venue: string; intervalHours: number }) {
    const name = toPerpsFundingVenueName(venue);
    return (
        <Trans>
            {name} (every {intervalHours}h)
        </Trans>
    );
}

const Section = memo(function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
    return (
        <section className="flex flex-col gap-1.5 border-t border-line pt-3 first:border-t-0 first:pt-0">
            <h3 className="text-xs font-semibold text-second">{title}</h3>
            {children}
        </section>
    );
});

const Row = memo(function Row({
    label,
    value,
    valueClassName,
}: {
    label: ReactNode;
    value: ReactNode;
    valueClassName?: string;
}) {
    return (
        <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="text-second">{label}</span>
            <span className={cn('text-right font-semibold tabular-nums text-main', valueClassName)}>{value}</span>
        </div>
    );
});

/** Funding of one market: the rate now, the predicted next one, a week of history and the trader's own. */
const PerpsFundingDetails = memo(function PerpsFundingDetails({ coin, funding, countdown, address }: DetailsProps) {
    const {
        predicted,
        isPredictedLoading,
        history,
        isHistoryLoading,
        isHistoryError,
        position,
        userFunding,
        isUserFundingLoading,
    } = usePerpsFundingDetails({ coin, address, enabled: true });
    const hyperliquid = predicted.find(({ isHyperliquid }) => isHyperliquid);
    const otherVenues = predicted.filter(({ isHyperliquid }) => !isHyperliquid);
    const userTotal = userFunding ? new BigNumber(userFunding.total) : undefined;
    const currentApr = formatApr(funding);
    const longsPaidCount = history.longsPaidCount;
    const hourCount = history.records.length;

    return (
        <div className="flex flex-col gap-3">
            <Section title={<Trans>Current rate</Trans>}>
                <div className="flex items-baseline justify-between gap-3">
                    <span className={cn('text-lg font-bold tabular-nums', rateClassName(funding))}>
                        {formatPerpsFunding(funding)}
                        <span className="ml-1 text-xs font-normal text-second">
                            <Trans>per hour</Trans>
                        </span>
                    </span>
                    <span className="text-xs tabular-nums text-second">
                        <Trans>{currentApr} APR</Trans>
                    </span>
                </div>
                <p className="text-xs font-semibold text-main">
                    <PayerText payer={getPerpsFundingPayer(funding)} />
                </p>
                <p className="text-xs text-second">
                    <Trans>
                        Funding is paid every hour between long and short positions, in proportion to position size.
                        Next payment in {countdown}.
                    </Trans>
                </p>
            </Section>

            <Section title={<Trans>Predicted next funding</Trans>}>
                {isPredictedLoading ? (
                    <Skeleton className="h-4 w-full" />
                ) : hyperliquid ? (
                    <>
                        <Row
                            label="Hyperliquid"
                            value={`${formatPerpsFunding(hyperliquid.hourlyRate)} · ${formatApr(hyperliquid.hourlyRate)}`}
                            valueClassName={rateClassName(hyperliquid.hourlyRate)}
                        />
                        {otherVenues.map((venue) => (
                            <Row
                                key={venue.venue}
                                label={<VenueLabel venue={venue.venue} intervalHours={venue.intervalHours} />}
                                value={`${formatPerpsFunding(venue.rate)} · ${formatApr(venue.hourlyRate)}`}
                                valueClassName={rateClassName(venue.rate)}
                            />
                        ))}
                        {otherVenues.length ? (
                            <p className="text-xs text-second">
                                <Trans>APR compares venues that settle at different intervals.</Trans>
                            </p>
                        ) : null}
                    </>
                ) : (
                    <p className="text-xs text-second">
                        <Trans>No prediction is published for this market.</Trans>
                    </p>
                )}
            </Section>

            <Section title={<Trans>Last 7 days</Trans>}>
                {isHistoryLoading ? (
                    <Skeleton className="h-16 w-full" />
                ) : history.records.length ? (
                    <>
                        <SimplePriceChart
                            records={history.records}
                            className="h-16 w-full"
                            aria-label={t`Hourly funding rate over the last 7 days`}
                            role="img"
                        />
                        <Row
                            label={<Trans>Average rate</Trans>}
                            value={`${formatPerpsFunding(history.averageRate)} · ${formatApr(history.averageRate)}`}
                            valueClassName={rateClassName(history.averageRate)}
                        />
                        <p className="text-xs text-second">
                            <Trans>
                                Longs paid in {longsPaidCount} of {hourCount} hours.
                            </Trans>
                        </p>
                    </>
                ) : (
                    <p className="text-xs text-second">
                        {isHistoryError ? (
                            <Trans>Funding history could not be loaded.</Trans>
                        ) : (
                            <Trans>No funding history yet.</Trans>
                        )}
                    </p>
                )}
            </Section>

            {position ? (
                <Section title={<Trans>Your position</Trans>}>
                    {isUserFundingLoading ? (
                        <Skeleton className="h-4 w-full" />
                    ) : userTotal ? (
                        <Row
                            label={
                                userTotal.isNegative() ? (
                                    <Trans>Paid in the last 7 days</Trans>
                                ) : (
                                    <Trans>Received in the last 7 days</Trans>
                                )
                            }
                            value={`${formatPerpsUsd(userTotal, { signed: true })}${userFunding?.complete ? '' : '+'}`}
                            valueClassName={rateClassName(userTotal.toFixed())}
                        />
                    ) : null}
                    <Row
                        label={<Trans>Since the position opened</Trans>}
                        value={formatPerpsFundingPaymentUsd(position.cumFunding.sinceOpen).display}
                    />
                </Section>
            ) : null}
        </div>
    );
});

interface PopoverProps extends DetailsProps {
    /** The metric the popover hangs from; `trigger` opens it. */
    renderMetric: (trigger: ReactNode) => ReactNode;
}

/** Desktop: the header's Funding metric opens the details in a popover under it. */
export const PerpsFundingPopover = memo(function PerpsFundingPopover({ renderMetric, ...props }: PopoverProps) {
    const [open, setOpen] = useState(false);
    return (
        <PopoverRoot open={open} onOpenChange={setOpen}>
            <PopoverAnchor asChild>
                <div>
                    {renderMetric(
                        <PopoverTrigger className="inline-flex items-center gap-0.5 outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-highlight">
                            <Trans>Funding/Countdown</Trans>
                            <ChevronDownIcon
                                aria-hidden
                                className={cn('size-3 shrink-0 transition-transform', { 'rotate-180': open })}
                            />
                        </PopoverTrigger>,
                    )}
                </div>
            </PopoverAnchor>
            <PopoverContent
                align="start"
                collisionPadding={12}
                aria-label={t`Funding details`}
                className="max-h-[var(--radix-popover-content-available-height)] w-80 overflow-y-auto"
            >
                <PerpsFundingDetails {...props} />
            </PopoverContent>
        </PopoverRoot>
    );
});

interface SheetProps extends DetailsProps {
    open: boolean;
    onClose: () => void;
}

/** Below the terminal width: the same details in a bottom sheet (a dialog from `md` up). */
export const PerpsFundingSheet = memo(function PerpsFundingSheet({ open, onClose, ...props }: SheetProps) {
    return (
        <ResponsiveModal open={open} onClose={onClose} title={<Trans>Funding</Trans>} size="sm">
            <div className="px-4 pb-4">
                <PerpsFundingDetails {...props} />
            </div>
        </ResponsiveModal>
    );
});
