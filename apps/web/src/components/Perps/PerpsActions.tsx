'use client';

import { useRouter } from '@bprogress/next';
import { Source, TxReactionType } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { RepostIcon } from '@dimensiondev/icons/RepostIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { ShareButtonWithAnimation } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { memo, useState } from 'react';

import { CopyLinkButton } from '#/components/Actions/CopyLinkButton.js';
import { LikeButton } from '#/components/Actions/LikeButton.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { toPerpsCoinDisplayName, toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import { openAndWaitForCloseComposeModal } from '#/controllers/openComposeModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { useShortShareUrl } from '#/hooks/useShortShareUrl.js';
import { createTxReaction } from '#/providers/firefly/endpoint/createTxReaction.js';
import { captureShareIconClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import type { PerpsMarketSource } from '#/providers/telemetry/capturePerpsEvent.js';
import type { PerpsActivity } from '#/providers/types/Firefly.js';

interface PerpsActionsProps {
    activity: PerpsActivity;
    marketSource?: PerpsMarketSource;
}

export const PerpsActions = memo<PerpsActionsProps>(function PerpsActions({ activity, marketSource }) {
    const isLogin = useIsLoginFirefly();
    const router = useRouter();
    const [isReposted, setIsReposted] = useState(false);

    const tradePath = toPerpsMarketPath(activity.coin, marketSource);
    const coinName = toPerpsCoinDisplayName(activity.coin); // "BTC-USDC" → "BTC"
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
                t`🔥 Spotted a sharp perps trade on Firefly! Trade $${coinName} and more with one tap. #Perps`,
                ' \n\n',
                longShareUrl,
            ],
        });

        if (result) {
            await createTxReaction(TxReactionType.SharePerps, '999', activity.tx_key, activity.owner);
            setIsReposted(true);
        }
    }, [isLogin, longShareUrl, activity, coinName]);

    return (
        <div className={classNames('mt-2 flex items-center justify-between gap-2')}>
            <ClickableButton
                className="flex items-center gap-1 rounded-lg !text-[12px] !font-normal !leading-5 !text-commonWarn"
                onClick={() => router.push(tradePath)}
            >
                <LightningIcon
                    variant="filled"
                    color="#ffb100"
                    width="28px"
                    height="28px"
                    className="rounded-full p-1 hover:bg-commonWarn/30"
                />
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
                            <RepostIcon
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
                    </MenuGroup>
                </MoreActionMenu>
            </div>
        </div>
    );
});
