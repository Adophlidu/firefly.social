'use client';

import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { useRouter } from '@tanstack/react-router';
import { memo } from 'react';

import { RecipientAvatar } from '#/components/Tips/RecipientAvatar.js';
import { RecipientInfo } from '#/components/Tips/RecipientInfo.js';
import { TipsRoutePath } from '#/helpers/tipsFlow.js';
import { useTipsStore } from '#/store/useTipsStore.js';

export const TipsRecipient = memo(function TipsRecipient() {
    const router = useRouter();
    const { recipient, recipientList, isSending } = useTipsStore();

    if (!recipient) return null;

    const selectable = recipientList.length > 1;

    return (
        <section>
            <h3 className="mb-2 text-left text-small font-medium leading-[18px] text-second">
                <Trans>To</Trans>
            </h3>
            <ClickableButton
                disabled={!selectable || isSending}
                className={cn(
                    'flex h-16 w-full items-center gap-3 rounded-2xl bg-input px-3 transition-colors disabled:!cursor-default disabled:!opacity-100 dark:bg-lightBg',
                    selectable ? 'hover:bg-line1 dark:hover:bg-bg' : '',
                )}
                onClick={() => {
                    router.navigate({ to: TipsRoutePath.SELECT_RECIPIENT });
                }}
            >
                <RecipientAvatar recipient={recipient} />
                <RecipientInfo recipient={recipient} />
                {selectable ? <ChevronRightIcon width={18} height={18} className="shrink-0 text-second" /> : null}
            </ClickableButton>
        </section>
    );
});
