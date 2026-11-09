'use client';

import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useRouter } from '@tanstack/react-router';
import { memo } from 'react';

import { isTipsStepReached, type TipsFormStep, TipsRoutePath } from '#/helpers/tipsFlow.js';
import { useTipsStore } from '#/store/useTipsStore.js';

const steps: Array<{ id: TipsFormStep; path: TipsRoutePath }> = [
    { id: 'recipient', path: TipsRoutePath.SELECT_RECIPIENT },
    { id: 'token', path: TipsRoutePath.SELECT_TOKEN },
    { id: 'amount', path: TipsRoutePath.AMOUNT },
];

function stepLabel(step: TipsFormStep) {
    switch (step) {
        case 'recipient':
            return <Trans>Recipient</Trans>;
        case 'token':
            return <Trans>Token</Trans>;
        case 'amount':
            return <Trans>Amount</Trans>;
    }
}

export const TipsStepBar = memo(function TipsStepBar({ step }: { step: TipsFormStep }) {
    const router = useRouter();
    const { recipientList, isSending } = useTipsStore();

    return (
        <ol aria-label={t`Send a tip`} className="mb-5 grid grid-cols-3 gap-1.5">
            {steps.map((item) => {
                const current = item.id === step;
                const reached = isTipsStepReached(item.id, step);
                const done = reached && !current;
                // Steps only open backwards: moving forward happens by making the current choice.
                const canOpen = done && !isSending && (item.id !== 'recipient' || recipientList.length > 1);

                return (
                    <li key={item.id} className="min-w-0">
                        <ClickableButton
                            type="button"
                            disabled={!canOpen}
                            aria-current={current ? 'step' : undefined}
                            // Current and finished steps are unclickable but must not get the disabled dimming.
                            className={cn(
                                'flex w-full flex-col gap-1.5 text-left text-xs font-medium leading-4 transition-colors disabled:cursor-default disabled:opacity-100',
                                {
                                    'text-main': current,
                                    'text-second': done,
                                    'text-third': !reached,
                                    'hover:text-main': canOpen,
                                },
                            )}
                            onClick={() => {
                                // Replace so jumping between steps does not swap the close button for back.
                                router.navigate({ to: item.path, replace: true });
                            }}
                        >
                            <span
                                className={cn(
                                    'h-1 rounded-full transition-colors',
                                    reached ? 'bg-main' : 'bg-secondaryLine',
                                )}
                            />
                            <span className="truncate">{stepLabel(item.id)}</span>
                        </ClickableButton>
                    </li>
                );
            })}
        </ol>
    );
});
