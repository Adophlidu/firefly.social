'use client';

import { NetworkType } from '@dimensiondev/enums';
import { CloseCircleIcon } from '@dimensiondev/icons/CloseCircleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { SendWithEVM, SendWithSolana } from '#/components/Tips/SendTipsButton.js';
import { TipsRecipient } from '#/components/Tips/TipsRecipient.js';
import { TipsStatus } from '#/components/Tips/TipsStatus.js';
import { TipsTokenInput } from '#/components/Tips/TipsTokenInput.js';
import { TokenAmountInput } from '#/components/Tips/TokenAmountInput.js';
import { useTipsStore } from '#/store/useTipsStore.js';

function TipsField({ label, children }: { label: ReactNode; children: ReactNode }) {
    return (
        <section className="text-left">
            <h3 className="mb-2 text-[13px] font-medium leading-[18px] text-second">{label}</h3>
            {children}
        </section>
    );
}

function FailedView() {
    const { error, reset } = useTipsStore();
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
            <ActionButton className="mt-8 h-11 text-medium" onClick={reset}>
                <Trans>Try again</Trans>
            </ActionButton>
        </div>
    );
}

export function TipsMainView() {
    const { recipient, showLoadingView, showFailedView } = useTipsStore();

    if (!recipient) return null;

    const button = recipient.networkType === NetworkType.Ethereum ? <SendWithEVM /> : <SendWithSolana />;

    if (showLoadingView) {
        return (
            <div className="flex flex-col pt-2">
                <TipsStatus
                    tone="pending"
                    icon={<LoadingIcon size={32} />}
                    title={<Trans>Sending</Trans>}
                    description={<Trans>The transaction is in progress.</Trans>}
                />
                <div className="mt-4">{button}</div>
            </div>
        );
    }

    if (showFailedView) return <FailedView />;

    return (
        <div className="flex flex-col gap-5">
            <TipsField label={<Trans>To</Trans>}>
                <TipsRecipient />
            </TipsField>
            <TipsField label={<Trans>Token</Trans>}>
                <TipsTokenInput />
            </TipsField>
            <TipsField label={<Trans>Amount</Trans>}>
                <TokenAmountInput />
            </TipsField>
            <div>{button}</div>
        </div>
    );
}
