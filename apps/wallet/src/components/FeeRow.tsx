import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import { formatPortfolioUSD } from '#/helpers/formatPortfolioUSD.js';

/** `loading` renders "-", `free` renders the no-fee copy, otherwise the USD amount. */
export type FeeValue = 'loading' | 'free' | { usd: number };

function resolveFeeValue(value: FeeValue): ReactNode {
    if (value === 'free') return <Trans>No execution fee</Trans>;
    if (value === 'loading') return '-';
    return formatPortfolioUSD(value.usd);
}

/**
 * Label-left / value-right fee line shared by the Transfer and Send footers
 * (Figma: `-` while the quote loads). `centered` renders the Transfer page's
 * standalone note instead. Reads the ui-v2 tokens — mount inside a `.ui-v2` scope.
 */
export const FeeRow = memo(function FeeRow({
    label,
    value,
    centered = false,
    className,
}: {
    label?: ReactNode;
    value: FeeValue;
    centered?: boolean;
    className?: string;
}) {
    if (centered) {
        return (
            <p className={classNames('text-center text-sm text-ui-v2-text-tertiary', className)}>
                {value === 'free' ? (
                    <Trans>No execution fee</Trans>
                ) : (
                    <>
                        <Trans>Execution fee</Trans>: {resolveFeeValue(value)}
                    </>
                )}
            </p>
        );
    }

    return (
        <div className={classNames('flex items-center justify-between gap-2 text-sm', className)}>
            <span className="text-ui-v2-text-tertiary">{label ?? <Trans>Execution fee</Trans>}</span>
            <span className="font-medium text-ui-v2-text-secondary">{resolveFeeValue(value)}</span>
        </div>
    );
});
