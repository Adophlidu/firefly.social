'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { ShareButtonWithAnimation } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { MenuItem } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { type HTMLProps, memo } from 'react';
import urlcat from 'urlcat';

import { CopyLinkButton } from '#/components/Actions/CopyLinkButton.js';
import { PostWithLinkButton } from '#/components/Actions/PostWithLinkButton.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { getPostUrl } from '#/helpers/getPostUrl.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { useShortShareUrl } from '#/hooks/useShortShareUrl.js';
import { captureShareIconClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { capturePostActionEvent } from '#/providers/telemetry/capturePostActionEvent.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface ShareProps extends HTMLProps<HTMLDivElement> {
    post: Post;
    disabled?: boolean;
}

export const Share = memo<ShareProps>(function Share({ post, disabled = false, className }) {
    const baseUrl = urlcat(SITE_URL, getPostUrl(post));
    const longUrl = useShareUrl(baseUrl);
    const { register } = useShortShareUrl(longUrl);

    return (
        <MoreActionMenu
            className={classNames('z-10', className)}
            loginRequired={false}
            disabled={disabled}
            buttonClassName="!text-second"
            button={
                <Tooltip content={<Trans>Share</Trans>} placement="top" disabled={disabled}>
                    <motion.div
                        onClick={() => {
                            captureShareIconClickEvent('Post');
                            capturePostActionEvent('share', post);
                        }}
                        whileTap={{ scale: 0.9 }}
                        className="group inline-flex size-7 items-center justify-center rounded-full hover:bg-link/[0.2] hover:text-link disabled:opacity-60"
                    >
                        <ShareButtonWithAnimation />
                    </motion.div>
                </Tooltip>
            }
        >
            <MenuGroup>
                <MenuItem>{({ close }) => <PostWithLinkButton link={longUrl} onClick={close} />}</MenuItem>
                <MenuItem>{({ close }) => <CopyLinkButton getLink={register} onClick={close} />}</MenuItem>
            </MenuGroup>
        </MoreActionMenu>
    );
});
