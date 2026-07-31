'use client';

import LightningIcon from '@dimensiondev/assets/lightning-sharp.svg';
import MirrorIcon from '@dimensiondev/assets/mirror.svg';
import ShareImageIcon from '@dimensiondev/assets/share-image.svg';
import { Source, TxReactionType } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { classNames } from '@dimensiondev/utils';
import { MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { memo, useState } from 'react';
import { useAsyncFn } from 'react-use';

import { CopyLinkButton } from '@/components/Actions/CopyLinkButton.js';
import { LikeButton } from '@/components/Actions/LikeButton.js';
import { MenuButton } from '@/components/Actions/MenuButton.js';
import { ClickableButton } from '@/components/ClickableButton.js';
import { MenuGroup } from '@/components/MenuGroup.js';
import { MoreActionMenu } from '@/components/MoreActionMenu.js';
import { ShareButtonWithAnimation } from '@/components/Posts/ShareButton.js';
import { Tooltip } from '@/components/Tooltip.js';
import { openAndWaitForCloseComposeModal } from '@/controllers/openComposeModal.js';
import { openLoginModalWithGuard } from '@/controllers/openLoginModal.js';
import { openShareImageModal } from '@/controllers/openShareImageModal.js';
import { useRouter } from '@/esm/navigation.js';
import { useIsLoginFirefly } from '@/hooks/useIsLoginFirefly.js';
import { useShareUrl } from '@/hooks/useShareUrl.js';
import { useShortShareUrl } from '@/hooks/useShortShareUrl.js';
import { createTxReaction } from '@/providers/firefly/endpoint/createTxReaction.js';
import { captureShareIconClickEvent } from '@/providers/telemetry/captureClickEvent.js';
import type { PerpsActivity } from '@/providers/types/Firefly.js';

interface PerpsActionsProps {
    activity: PerpsActivity;
}

function resolvePerpsTradeUrl(coin: string) {
    return `/perpetuals/${encodeURIComponent(coin)}`;
}

export const PerpsActions = memo<PerpsActionsProps>(function PerpsActions({ activity }) {
    const isLogin = useIsLoginFirefly();
    const router = useRouter();
    const [isReposted, setIsReposted] = useState(false);

    const tradePath = resolvePerpsTradeUrl(activity.coin);
    const longShareUrl = useShareUrl(`${SITE_URL}${tradePath}`);
    const { register } = useShortShareUrl(longShareUrl);

    const [{ loading: handleMirrorLoading }, handleMirror] = useAsyncFn(async () => {
        if (!isLogin) {
            openLoginModalWithGuard();
            return;
        }

        const result = await openAndWaitForCloseComposeModal({
            type: 'compose',
            chars: [
                t`🔥 Spotted a sharp perps trade on Firefly! Trade $BTC and more with one tap. #Perps`,
                ' \n\n',
                longShareUrl,
            ],
        });

        if (result) {
            await createTxReaction(TxReactionType.SharePerps, '999', activity.tx_key, activity.owner);
            setIsReposted(true);
        }
    }, [isLogin, longShareUrl, activity]);

    return (
        <div className={classNames('mt-2 flex items-center justify-between gap-2')}>
            <ClickableButton
                className="flex items-center gap-1 rounded-lg !text-[12px] !font-normal !leading-5 !text-commonWarn"
                onClick={() => router.push(tradePath)}
            >
                <LightningIcon width="28px" height="28px" className="rounded-full p-1 hover:bg-commonWarn/30" />
                <Trans>Trade</Trans>
            </ClickableButton>
            <div className="flex items-center gap-5">
                <div
                    className={classNames('flex items-center gap-1 text-sm text-second', {
                        '!text-secondarySuccess': isReposted,
                    })}
                >
                    <Tooltip placement="top" content={<Trans>Repost</Trans>}>
                        <ClickableButton
                            loading={handleMirrorLoading}
                            className="inline-flex size-7 items-center justify-center rounded-full text-second hover:bg-secondarySuccess/[.20] hover:text-secondarySuccess"
                            onClick={handleMirror}
                        >
                            <MirrorIcon
                                className={classNames('size-4', {
                                    'text-secondarySuccess': isReposted,
                                })}
                            />
                        </ClickableButton>
                    </Tooltip>
                </div>
                <LikeButton type={Source.Perps} data={activity} />

                <MoreActionMenu
                    buttonClassName="!text-second"
                    button={
                        <Tooltip placement="top" content={<Trans>Share</Trans>}>
                            <motion.div
                                onClick={() => captureShareIconClickEvent('Perps')}
                                whileTap={{ scale: 0.9 }}
                                className="inline-flex size-7 items-center justify-center rounded-full hover:bg-link/[0.2] hover:text-link disabled:opacity-60"
                            >
                                <ShareButtonWithAnimation />
                            </motion.div>
                        </Tooltip>
                    }
                >
                    <MenuGroup>
                        <MenuItem>{({ close }) => <CopyLinkButton getLink={register} onClick={close} />}</MenuItem>
                        <MenuItem>
                            {({ close }) => (
                                <MenuButton
                                    onClick={() => {
                                        close();
                                        openShareImageModal({
                                            imageUrl: `${SITE_URL}/api/og/perps/${activity.tx_key}/image`,
                                            aspectRatio: '432 / 226',
                                            fileName: 'firefly_perps_share.jpg',
                                            enableCopy: true,
                                            onPost: handleMirror,
                                        });
                                    }}
                                >
                                    <ShareImageIcon width={18} height={18} className="text-main" />
                                    <span className="font-bold leading-[22px] text-main">
                                        <Trans>Share Image</Trans>
                                    </span>
                                </MenuButton>
                            )}
                        </MenuItem>
                    </MenuGroup>
                </MoreActionMenu>
            </div>
        </div>
    );
});
