import { RefreshIcon } from '@dimensiondev/icons/RefreshIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

import type { SendNetworkFee } from '#/hooks/send/useSendNetworkFeeQuery.js';

/** Label-left / value-right fee line of the send amount page (Figma 2976:2893). */
export const SendFeeLine = memo(function SendFeeLine({ label, children }: { label: ReactNode; children: ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-ui-v2-text-tertiary">{label}</span>
            <span className="font-medium text-ui-v2-text-secondary">{children}</span>
        </div>
    );
});

/** The network-fee line of the send amount page: estimate, retry on error, dash while idle. */
export const SendNetworkFeeLine = memo(function SendNetworkFeeLine({
    fee,
}: {
    fee: {
        data: SendNetworkFee | null | undefined;
        isFetching: boolean;
        error: unknown;
        refetch: () => void;
    };
}) {
    return (
        <SendFeeLine label={<Trans>Network Fee</Trans>}>
            {fee.isFetching ? (
                <LoadingIcon size="sm" />
            ) : fee.data ? (
                <>
                    {renderShrankPrice(formatPrice(fee.data.amount) ?? '-')} ${fee.data.symbol} ≈ $
                    {renderShrankPrice(formatPrice(fee.data.usd) ?? '-')}
                </>
            ) : fee.error ? (
                <ClickableButton className="flex items-center gap-1" onClick={() => fee.refetch()} type="button">
                    -
                    <RefreshIcon width={14} height={14} />
                </ClickableButton>
            ) : (
                '-'
            )}
        </SendFeeLine>
    );
});
