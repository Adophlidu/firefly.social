'use client';

import { useCopyText as useCopyTextBase } from '@dimensiondev/hooks/useCopyText';
import { t } from '@lingui/core/macro';
import { useCallback } from 'react';

import { enqueueSuccessMessage, type MessageOptions } from '#/helpers/enqueueMessage.js';

export interface ImmediateOptions {
    enqueueSuccessMessage?: boolean;
    messageOptions?: MessageOptions;
}

export function useCopyText(
    text: string,
    options: Pick<ImmediateOptions, 'enqueueSuccessMessage'> = { enqueueSuccessMessage: true },
) {
    const [copied, copy] = useCopyTextBase(text);

    const handleCopy = useCallback(
        (immediateText?: string, immediateOptions?: ImmediateOptions) => {
            copy(immediateText);
            const finalOptions = { enqueueSuccessMessage: options.enqueueSuccessMessage, ...immediateOptions };
            if (finalOptions.enqueueSuccessMessage) enqueueSuccessMessage(t`Copied`, finalOptions.messageOptions);
        },
        [copy, options.enqueueSuccessMessage],
    );

    return [copied, handleCopy] as const;
}
