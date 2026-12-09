'use client';

import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { ShareButtonWithAnimation } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { cn } from '@dimensiondev/utils/cn';
import { MenuItem } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { memo } from 'react';

import { CopyLinkButton } from '#/components/Actions/CopyLinkButton.js';
import { PostWithLinkButton } from '#/components/Actions/PostWithLinkButton.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { PolymarketShareMenuItems } from '#/components/Prediction/PolymarketShareMenuItems.js';
import type { PolymarketShareImagePayload } from '#/hooks/prediction/usePolymarketShareImageActions.js';
import { captureShareIconClickEvent, type ShareIconCellType } from '#/providers/telemetry/captureClickEvent.js';

interface ShareActionProps {
    /** The original (long) link — "Post with link" composes with this, never a shortlink. */
    link: string;
    /** Resolves the short link — called (and awaited) only by "Copy link" when clicked. */
    register: () => Promise<string>;
    /** Extra telemetry fired on the icon click itself — never triggers `register()`. */
    onIconClick?: () => void;
    cellType?: ShareIconCellType;
    /** FW-7696 — renders "Post with image" / "Share image" above the link options. */
    shareImage?: PolymarketShareImagePayload | null;
    /** Overrides the trigger box (size, radius, hover colors), e.g. to match an `IconButton` in a page header. */
    buttonClassName?: string;
    /** `lg` (24px) matches the other icons in a page header. */
    iconSize?: 'md' | 'lg';
}

export const ShareAction = memo(function ShareAction({
    link,
    register,
    onIconClick,
    cellType,
    shareImage,
    buttonClassName,
    iconSize,
}: ShareActionProps) {
    const { t } = useLingui();

    return (
        <MoreActionMenu
            className="z-10"
            buttonProps={{ 'aria-label': t`Share` }}
            tooltip={<Trans>Share</Trans>}
            button={
                <motion.span
                    data-testid={cellType === 'Prediction' ? 'prediction-activity-share' : undefined}
                    onClick={() => {
                        if (cellType) captureShareIconClickEvent(cellType);
                        onIconClick?.();
                    }}
                    whileTap={{ scale: 0.9 }}
                    className={cn(
                        'inline-flex size-7 items-center justify-center rounded-full text-second hover:bg-link/[0.2] hover:text-link',
                        buttonClassName,
                    )}
                >
                    <ShareButtonWithAnimation size={iconSize} />
                </motion.span>
            }
        >
            <MenuGroup>
                {shareImage ? <PolymarketShareMenuItems payload={shareImage} /> : null}
                <MenuItem>{({ close }) => <PostWithLinkButton link={link} onClick={close} />}</MenuItem>
                <MenuItem>{({ close }) => <CopyLinkButton getLink={register} onClick={close} />}</MenuItem>
            </MenuGroup>
        </MoreActionMenu>
    );
});
