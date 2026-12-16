'use client';

import { FileMimeType } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { SendIcon } from '@dimensiondev/icons/SendIcon';
import { formatPerpsPrice } from '@dimensiondev/perps-core/utils';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import BigNumber from 'bignumber.js';
import { memo } from 'react';

import { toRawPerpsMarketName } from '#/components/Perps/marketSelection.js';
import { openComposeModal } from '#/controllers/openComposeModal.js';
import { openShareImageModal } from '#/controllers/openShareImageModal.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import {
    PERPS_SHARE_IMAGE_ASPECT_RATIO,
    PERPS_SHARE_IMAGE_FILE_NAME,
    toPerpsShareLink,
} from '#/helpers/perpsShareImage.js';
import { createLocalMediaObject } from '#/helpers/resolveMediaObjectUrl.js';
import { useAllConnections } from '#/hooks/useAllConnections.js';
import { useFireflyAccountAvatar } from '#/hooks/useFireflyAccountAvatar.js';
import { fetchPerpsShareImage } from '#/services/fetchPerpsShareImage.js';

interface PerpsSharePosition {
    coin: string;
    /** Signed size; negative for a short. */
    szi: string;
    entryPx: string;
    /** Return on equity as a fraction, e.g. "0.3842". */
    returnOnEquity: string;
    leverage: { value: number };
}

interface Props {
    position: PerpsSharePosition;
    /** Current mark price; the card is not offered until it is known. */
    markPrice?: string;
    szDecimals?: number;
    /** The trader's address, shown when the profile has no name. */
    address?: string;
    /** Whose position this is, when it is not the viewer's own: their name and avatar go on the card. */
    owner?: { displayName: string; avatarUrl?: string };
    className?: string;
}

function formatDollarPrice(value: string, szDecimals: number) {
    return `$${formatPerpsPrice(value, szDecimals)}`;
}

// The preview shows a blob: object URL; revoke the previous one when a new card is generated.
let lastObjectUrl: string | null = null;

/**
 * The share entry on an open position: the user's own, or someone else's when `owner` is given. One click renders the card and opens
 * its preview, which offers Copy, Download and Post. The card shows the return in percent only:
 * a dollar amount would give away the size of the account.
 */
export const PerpsPositionShareButton = memo(function PerpsPositionShareButton({
    position,
    markPrice,
    szDecimals,
    address,
    owner,
    className,
}: Props) {
    // The name and avatar the user sees on their own Firefly profile.
    const { data: connections } = useAllConnections();
    const avatarUrl = useFireflyAccountAvatar();

    const side = new BigNumber(position.szi).gte(0) ? 'long' : 'short';
    const coin = toRawPerpsMarketName(position.coin);
    const displayName =
        owner?.displayName ||
        connections?.fireflyAccount?.displayName ||
        (address ? formatAddressEthereum(address, 4) : '');
    const cardAvatarUrl = owner ? owner.avatarUrl : avatarUrl || undefined;

    const [{ loading }, openPreview] = useAsyncFn(async () => {
        if (!markPrice || szDecimals === undefined) return;

        try {
            const blob = await fetchPerpsShareImage({
                coin,
                side,
                leverage: position.leverage.value,
                roe: new BigNumber(position.returnOnEquity).times(100).toNumber(),
                entryPrice: formatDollarPrice(position.entryPx, szDecimals),
                markPrice: formatDollarPrice(markPrice, szDecimals),
                identity: { displayName, avatarUrl: cardAvatarUrl },
            });
            if (lastObjectUrl) URL.revokeObjectURL(lastObjectUrl);
            lastObjectUrl = URL.createObjectURL(blob);
            openShareImageModal({
                imageUrl: lastObjectUrl,
                aspectRatio: PERPS_SHARE_IMAGE_ASPECT_RATIO,
                fileName: PERPS_SHARE_IMAGE_FILE_NAME,
                enableCopy: true,
                onPost: () => {
                    const file = new File([blob], PERPS_SHARE_IMAGE_FILE_NAME, {
                        type: blob.type || FileMimeType.PNG,
                    });
                    openComposeModal({
                        type: 'compose',
                        chars: toPerpsShareLink(coin, side),
                        images: [createLocalMediaObject(file)],
                    });
                },
            });
        } catch {
            enqueueErrorMessage(t`Failed to generate the share image. Please try again.`);
        }
    }, [cardAvatarUrl, coin, displayName, markPrice, position, side, szDecimals]);

    if (!markPrice || szDecimals === undefined || !displayName) return null;

    return (
        <Tooltip placement="top" content={<Trans>Share</Trans>}>
            <button
                type="button"
                data-testid="perps-position-share"
                aria-label={t`Share`}
                disabled={loading}
                className={cn(
                    'relative inline-flex size-7 shrink-0 items-center justify-center rounded-full text-second hover:bg-link/[0.2] hover:text-link',
                    "[@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-2 [@media(pointer:coarse)]:after:content-['']",
                    className,
                )}
                onClick={() => void openPreview()}
            >
                {/* The card is rendered on the server, which takes a moment. */}
                {loading ? (
                    <LoadingIcon size="md" />
                ) : (
                    <SendIcon variant="filled" width={16} height={16} className="text-[#8E96FF]" />
                )}
            </button>
        </Tooltip>
    );
});
