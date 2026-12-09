'use client';

import { ImageIcon } from '@dimensiondev/icons/ImageIcon';
import { SendIcon } from '@dimensiondev/icons/SendIcon';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { ShareButtonWithAnimation } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { openPolymarketSharePreview } from '#/components/Prediction/openPolymarketSharePreview.js';
import { PolymarketShareMenuItems } from '#/components/Prediction/PolymarketShareMenuItems.js';
import {
    type PolymarketShareImagePayload,
    usePolymarketShareImageActions,
} from '#/hooks/prediction/usePolymarketShareImageActions.js';

interface PredictionPositionShareButtonProps {
    payload: PolymarketShareImagePayload;
    className?: string;
}

/**
 * FW-7696 AC-9 — the hover share entry on a position cell (desktop). Opens a menu with
 * "Post with image" / "Share image".
 */
export const PredictionPositionShareButton = memo(function PredictionPositionShareButton({
    payload,
    className,
}: PredictionPositionShareButtonProps) {
    const { t } = useLingui();

    return (
        <MoreActionMenu
            className={className}
            buttonProps={{ 'aria-label': t`Share` }}
            tooltip={<Trans>Share</Trans>}
            button={
                <span
                    data-testid="prediction-position-share"
                    className="inline-flex size-7 items-center justify-center rounded-full text-second hover:bg-link/[0.2] hover:text-link"
                >
                    <ShareButtonWithAnimation />
                </span>
            }
        >
            <MenuGroup>
                <PolymarketShareMenuItems payload={payload} />
            </MenuGroup>
        </MoreActionMenu>
    );
});

interface PredictionPositionShareSheetProps {
    payload: PolymarketShareImagePayload;
    open: boolean;
    onClose: () => void;
}

/**
 * FW-7696 AC-10 — the bottom options opened by a long-press on the cell in mobile mode.
 */
export const PredictionPositionShareSheet = memo(function PredictionPositionShareSheet({
    payload,
    open,
    onClose,
}: PredictionPositionShareSheetProps) {
    const { isPosting, postWithImage } = usePolymarketShareImageActions(payload);

    return (
        <BottomSheet open={open} onClose={onClose}>
            <div className="flex flex-col gap-1">
                <button
                    type="button"
                    className="flex h-12 items-center gap-3 rounded-lg px-3 text-left hover:bg-bg"
                    onClick={async () => {
                        await postWithImage();
                        onClose();
                    }}
                >
                    {isPosting ? <LoadingIcon size="md" /> : <SendIcon width={20} height={20} />}
                    <span className="font-bold text-main">
                        <Trans>Post with image</Trans>
                    </span>
                </button>
                <button
                    type="button"
                    className="flex h-12 items-center gap-3 rounded-lg px-3 text-left hover:bg-bg"
                    onClick={() => {
                        onClose();
                        openPolymarketSharePreview(payload, postWithImage);
                    }}
                >
                    <ImageIcon width={20} height={20} />
                    <span className="font-bold text-main">
                        <Trans>Share image</Trans>
                    </span>
                </button>
            </div>
        </BottomSheet>
    );
});
