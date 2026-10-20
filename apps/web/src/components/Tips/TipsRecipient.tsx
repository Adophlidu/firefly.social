'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { cn } from '@dimensiondev/utils/cn';
import { useRouter } from '@tanstack/react-router';
import { memo, useCallback } from 'react';

import { RecipientAvatar } from '#/components/Tips/RecipientAvatar.js';
import { RecipientInfo } from '#/components/Tips/RecipientInfo.js';
import { TipsRoutePath } from '#/components/Tips/TipsModalRouter.js';
import { useTipsStore } from '#/store/useTipsStore.js';

export const TipsRecipient = memo(function TipsRecipient() {
    const router = useRouter();
    const { recipient, recipientList } = useTipsStore();

    const selectable = recipientList.length > 1;
    const openRecipientSelector = useCallback(() => {
        if (!selectable) return;

        router.navigate({ to: TipsRoutePath.SELECT_RECIPIENT });
    }, [router, selectable]);

    if (!recipient) return null;

    return (
        <button
            type="button"
            disabled={!selectable}
            className={cn(
                'flex h-16 w-full items-center gap-3 rounded-2xl bg-input px-4 transition-colors dark:bg-lightBg',
                selectable ? 'cursor-pointer hover:bg-line1 dark:hover:bg-bg' : 'cursor-default',
            )}
            onClick={openRecipientSelector}
        >
            <RecipientAvatar recipient={recipient} />
            <RecipientInfo recipient={recipient} />
            {selectable ? <ChevronDownIcon width={18} height={18} className="shrink-0 text-second" /> : null}
        </button>
    );
});
