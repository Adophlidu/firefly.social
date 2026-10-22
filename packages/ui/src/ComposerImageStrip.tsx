'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { ChatFileChip } from '@dimensiondev/ui/ChatFileChip';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

export interface ComposerImageStripItem {
    readonly id: string;
    readonly previewUrl: string;
    readonly filename: string;
    /** Non-image types render as a file chip instead of a thumbnail. Omit for an image. */
    readonly mediaType?: string;
}

export interface ComposerImageStripProps {
    attachments: readonly ComposerImageStripItem[];
    onRemove: (id: string) => void;
}

export const ComposerImageStrip = memo(function ComposerImageStrip({ attachments, onRemove }: ComposerImageStripProps) {
    const { t } = useLingui();
    if (attachments.length === 0) return null;

    return (
        <div className="flex flex-wrap gap-2">
            {attachments.map((attachment) => (
                <div key={attachment.id} className="relative">
                    {attachment.mediaType && !attachment.mediaType.startsWith('image/') ? (
                        <ChatFileChip filename={attachment.filename} />
                    ) : (
                        // Blob and data URLs cannot go through next/image.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={attachment.previewUrl}
                            alt={attachment.filename}
                            draggable={false}
                            className="size-16 rounded-2xl object-cover"
                        />
                    )}
                    <Tooltip content={t`Remove attachment`} placement="top">
                        <button
                            type="button"
                            aria-label={t`Remove attachment`}
                            className="bg-main text-primaryBottom absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full"
                            onClick={() => onRemove(attachment.id)}
                        >
                            <CloseIcon width={12} height={12} strokeWidth={2.5} />
                        </button>
                    </Tooltip>
                </div>
            ))}
        </div>
    );
});
