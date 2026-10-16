'use client';

import { NetworkType } from '@dimensiondev/enums';
import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';

import { SendWithEVM, SendWithSolana } from '#/components/Tips/SendTipsButton.js';
import { TipsRecipient } from '#/components/Tips/TipsRecipient.js';
import { TipsTokenInput } from '#/components/Tips/TipsTokenInput.js';
import { TokenAmountInput } from '#/components/Tips/TokenAmountInput.js';
import { useTipsStore } from '#/store/useTipsStore.js';

function LoadingView() {
    return (
        <div className="flex flex-col items-center gap-4 bg-lightBottom dark:bg-darkBottom">
            <LoadingIcon size={54} className="text-highlight" />
            <p className="text-2xl font-semibold text-main">
                <Trans>Sending</Trans>
            </p>
            <p className="text-sm text-second">
                <Trans>The transaction is in progress.</Trans>
            </p>
        </div>
    );
}

function FailedView() {
    const { error, reset } = useTipsStore();
    return (
        <>
            <div className="flex flex-col items-center gap-4 bg-lightBottom dark:bg-darkBottom">
                <CloseCircleIcon variant="filled" color="#ff3545" width={64} height={64} />
                <p className="text-2xl font-semibold text-main">
                    <Trans>Transaction failed</Trans>
                </p>
                <div className="mt-4 line-clamp-2 w-full break-all text-sm text-second">{error?.message}</div>
            </div>
            <div className="flex w-full items-center gap-2">
                <ActionButton
                    className="mt-12 h-10 w-full rounded-lg text-medium"
                    onClick={() => {
                        reset();
                    }}
                >
                    <Trans>Try again</Trans>
                </ActionButton>
            </div>
        </>
    );
}

export function TipsMainView() {
    const { recipient, showLoadingView, showFailedView } = useTipsStore();

    if (!recipient) return null;

    const button = recipient ? (
        recipient.networkType === NetworkType.Ethereum ? (
            <SendWithEVM />
        ) : (
            <SendWithSolana />
        )
    ) : null;

    if (showLoadingView) {
        return (
            <div className="flex size-full flex-col justify-between pt-6">
                <LoadingView />
                {button}
            </div>
        );
    }

    if (showFailedView) {
        return (
            <div className="flex size-full flex-col justify-between pt-6">
                <FailedView />
            </div>
        );
    }

    return (
        <>
            <div className="relative h-full">
                <TipsRecipient />
                <TokenAmountInput />
                <TipsTokenInput />
                {button}
            </div>
        </>
    );
}
