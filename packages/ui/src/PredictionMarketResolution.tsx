'use client';

import { BetsMarketResolveStatus } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils';
import { Fragment, type ReactNode } from 'react';

interface BetsMarketOutcome {
    label: string;
    price: string;
}

export interface PredictionMarketResolutionProps {
    market: {
        statusList?: BetsMarketResolveStatus[];
        outcomes: BetsMarketOutcome[];
    };
    /** Localized status text, e.g. `<Trans>Outcome proposed: {outcomeLabel}</Trans>`. outcomeLabel is '-' when there is no clear leading outcome. */
    renderStatusLabel: (status: BetsMarketResolveStatus, outcomeLabel: string) => ReactNode;
}

export function PredictionMarketResolution({ market, renderStatusLabel }: PredictionMarketResolutionProps) {
    const statusList = market.statusList;
    if (!statusList?.length) return null;

    const outcomeLabel =
        market.outcomes.length >= 2
            ? market.outcomes.reduce((best, cur) =>
                  Number.parseFloat(cur.price) > Number.parseFloat(best.price) ? cur : best,
              ).label
            : '';

    return (
        <div className="mt-6 flex flex-col items-center p-4">
            {statusList.map((status, i) => {
                const isOdd = i % 2 === 0;

                return (
                    <Fragment key={`${status}-${i}`}>
                        <div
                            className={classNames(
                                'flex h-12 max-w-full min-w-0 items-center justify-center truncate rounded-2xl border-2 border-dashed px-4 text-sm font-semibold',
                                isOdd
                                    ? 'border-[#8E96FF] bg-[rgba(142,150,255,0.10)] text-[#5E69FF]'
                                    : 'border-[#FFB100] bg-[rgba(255,177,0,0.10)] text-[#FFAA16]',
                            )}
                        >
                            {renderStatusLabel(status, outcomeLabel || '-')}
                        </div>
                        {i < statusList.length - 1 ? <div className="h-10 w-0.5 bg-[#8E96FF]" /> : null}
                    </Fragment>
                );
            })}
        </div>
    );
}
