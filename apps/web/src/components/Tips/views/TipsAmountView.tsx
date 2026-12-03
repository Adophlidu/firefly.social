'use client';

import { NetworkType } from '@dimensiondev/enums';
import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { useDefaultTipToken } from '#/components/Tips/hooks/useDefaultTipToken.js';
import { SendWithEVM, SendWithSolana } from '#/components/Tips/SendTipsButton.js';
import { TipsRecipient } from '#/components/Tips/TipsRecipient.js';
import { TipsStatus } from '#/components/Tips/TipsStatus.js';
import { TokenAmountInput } from '#/components/Tips/TokenAmountInput.js';
import { useTipsStore } from '#/store/useTipsStore.js';

function FailedView() {
    const { error, update } = useTipsStore();
    return (
        <div className="flex flex-col pt-2">
            <TipsStatus
                tone="danger"
                icon={<CloseCircleIcon variant="filled" width={36} height={36} />}
                title={<Trans>Transaction failed</Trans>}
                description={
                    error?.message ? (
                        <p className="mt-2 line-clamp-3 break-words rounded-xl bg-bg px-3 py-2 text-left text-xs leading-[18px]">
                            {error.message}
                        </p>
                    ) : null
                }
            />
            <ActionButton
                className="mt-8 flex-none"
                onClick={() => {
                    update({ hash: null, hasError: false, error: null, isSending: false });
                }}
            >
                <Trans>Try again</Trans>
            </ActionButton>
        </div>
    );
}

export const TipsAmountView = memo(function TipsAmountView() {
    const { recipient, showLoadingView, showFailedView } = useTipsStore();
    const { isLoading: tokenLoading } = useDefaultTipToken();

    if (!recipient) return null;

    const button = recipient.networkType === NetworkType.Ethereum ? <SendWithEVM /> : <SendWithSolana />;

    if (showLoadingView) {
        return (
            <div className="flex flex-col pt-2">
                <TipsStatus
                    tone="pending"
                    icon={<LoadingIcon size="xl" />}
                    title={<Trans>Sending</Trans>}
                    description={<Trans>The transaction is in progress.</Trans>}
                />
                <div className="mt-4">{button}</div>
            </div>
        );
    }

    if (showFailedView) return <FailedView />;

    return (
        <div className="flex min-h-full flex-col gap-5">
            <TipsRecipient />
            <div className="flex flex-1 flex-col justify-center">
                <TokenAmountInput tokenLoading={tokenLoading} />
            </div>
            <div>{button}</div>
        </div>
    );
});
