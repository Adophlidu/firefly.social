'use client';

import { XMarkIcon } from '@heroicons/react/24/outline';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import type { ImageAttachmentDraft } from '#/lib/imageAttachments.js';

interface ComposerImageStripProps {
    attachments: readonly ImageAttachmentDraft[];
    onRemove: (id: string) => void;
}

export const ComposerImageStrip = memo(function ComposerImageStrip({ attachments, onRemove }: ComposerImageStripProps) {
    const { t } = useLingui();
    if (attachments.length === 0) return null;

    return (
        <div className="flex flex-wrap gap-2">
            {attachments.map((attachment) => (
                <div key={attachment.id} className="relative">
                    {/* Blob URLs cannot go through next/image. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={attachment.previewUrl}
                        alt={attachment.filename}
                        className="size-16 rounded-2xl object-cover"
                    />
                    <button
                        type="button"
                        aria-label={t`Remove image`}
                        className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-main text-primaryBottom"
                        onClick={() => onRemove(attachment.id)}
                    >
                        <XMarkIcon width={12} height={12} strokeWidth={2.5} />
                    </button>
                </div>
            ))}
        </div>
    );
});
