'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { RecipientAvatar } from '#/components/Tips/RecipientAvatar.js';
import { RecipientInfo } from '#/components/Tips/RecipientInfo.js';
import { useTipsStore } from '#/store/useTipsStore.js';

export const TipsRecipient = memo(function TipsRecipient() {
    const { recipient } = useTipsStore();

    if (!recipient) return null;

    return (
        <div className="flex h-16 items-center gap-3 rounded-2xl bg-input px-4 dark:bg-lightBg">
            <span className="shrink-0 text-small font-medium text-second">
                <Trans>To</Trans>
            </span>
            <RecipientAvatar recipient={recipient} />
            <RecipientInfo recipient={recipient} />
        </div>
    );
});
