import { PlayIcon } from '@dimensiondev/icons/PlayIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { memo } from 'react';

import { openPreviewMedia } from '#/bridge/host.js';
import { resolveDmMediaLayout } from '#/components/DirectMessages/mediaLayout.js';
import { MessageCaption } from '#/components/DirectMessages/MessageCaption.js';
import type { DirectMessageItem } from '#/components/DirectMessages/types.js';

type MediaMessageItem = Extract<DirectMessageItem, { kind: 'media' }>;

export const MediaMessage = memo(function MediaMessage({ item }: { item: MediaMessageItem }) {
    const isPending = item.status === 'pending';
    const isSingle = item.attachments.length === 1;

    return (
        <div className="overflow-hidden rounded-2xl border border-line bg-lightBg p-1">
            <div
                className={classNames('grid max-w-[420px] gap-1 overflow-hidden rounded-xl', {
                    'grid-cols-2': item.attachments.length > 1,
                })}
            >
                {item.attachments.map((attachment, index) => {
                    const mediaLayout = resolveDmMediaLayout(attachment);

                    return (
                        <button
                            key={`${item.id}-${index}`}
                            type="button"
                            className={classNames(
                                'relative flex items-center justify-center overflow-hidden bg-black/5',
                                {
                                    'size-36': !isSingle,
                                    'max-h-[420px] max-w-[min(72vw,420px)]': isSingle,
                                },
                            )}
                            style={
                                isSingle
                                    ? {
                                          width: `min(72vw, ${mediaLayout.width}px)`,
                                          aspectRatio: mediaLayout.aspectRatio,
                                      }
                                    : undefined
                            }
                            aria-label={attachment.type === 'video' ? t`Preview video` : t`Preview image`}
                            onClick={() => openPreviewMedia({ index, medias: item.attachments })}
                        >
                            {attachment.type === 'video' ? (
                                <video
                                    src={attachment.url}
                                    poster={attachment.coverUrl}
                                    width={attachment.width}
                                    height={attachment.height}
                                    muted
                                    playsInline
                                    preload="metadata"
                                    className={classNames('block object-contain', {
                                        'size-36 object-cover': !isSingle,
                                        'size-full': isSingle,
                                    })}
                                />
                            ) : (
                                <img
                                    src={attachment.coverUrl ?? attachment.url}
                                    alt=""
                                    width={attachment.width}
                                    height={attachment.height}
                                    className={classNames('block object-contain', {
                                        'size-36 object-cover': !isSingle,
                                        'size-full': isSingle,
                                    })}
                                />
                            )}
                            {attachment.type === 'video' ? (
                                <span className="pointer-events-none absolute inset-0 grid place-items-center bg-black/10 text-white">
                                    <span className="grid size-10 place-items-center rounded-full bg-black/55 shadow-md">
                                        <PlayIcon variant="filled" width={16} height={16} />
                                    </span>
                                </span>
                            ) : null}
                            {isPending ? (
                                <span className="pointer-events-none absolute inset-0 grid place-items-center bg-black/20">
                                    <span className="size-6 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                                </span>
                            ) : null}
                        </button>
                    );
                })}
            </div>
            <MessageCaption content={item.content} variant="attached" />
        </div>
    );
});
