'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { LayersIcon } from '@dimensiondev/icons/LayersIcon';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { memo } from 'react';

import { PostCollect } from '#/components/Posts/PostCollect.js';
import { openCollectPostModal } from '#/controllers/openCollectPostModal.js';
import { closeDraggablePopover, openDraggablePopover } from '#/controllers/openDraggablePopover.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface CollectProps {
    post: Post;
    count?: number;
    disabled?: boolean;
    collected?: boolean;
    hiddenCount?: boolean;
}

export const Collect = memo<CollectProps>(function Collect({
    count,
    disabled = false,
    collected,
    hiddenCount = false,
    post,
}) {
    const isMedium = useIsMedium();

    return (
        <ClickableArea
            className={classNames('flex w-min items-center text-second hover:text-collected md:space-x-2', {
                'opacity-50': disabled,
            })}
        >
            <Tooltip
                content={collected ? <Trans>Collected</Trans> : <Trans>Collect</Trans>}
                placement="top"
                disabled={disabled}
            >
                <motion.button
                    className="inline-flex size-7 items-center justify-center rounded-full hover:bg-collected/[.20]"
                    whileTap={{ scale: 0.9 }}
                    disabled={disabled}
                    onClick={(ev) => {
                        ev.preventDefault();
                        ev.stopPropagation();
                        if (disabled) return;
                        if (isMedium) {
                            openCollectPostModal({
                                post,
                            });
                        } else {
                            openDraggablePopover({
                                content: (
                                    <PostCollect
                                        post={post}
                                        onClose={() => {
                                            closeDraggablePopover();
                                        }}
                                    />
                                ),
                            });
                        }
                    }}
                >
                    <LayersIcon width={17} height={16} className={collected ? 'text-collected' : ''} />
                </motion.button>
            </Tooltip>
            {!hiddenCount && count ? (
                <span
                    className={classNames('text-xs', {
                        'font-medium': !collected,
                        'font-bold': !!collected,
                        'text-collected': !!collected,
                    })}
                >
                    {nFormatter(count)}
                </span>
            ) : null}
        </ClickableArea>
    );
});
