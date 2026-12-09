'use client';

import { Source, TxReactionType } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { RepostIcon } from '@dimensiondev/icons/RepostIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { ShareButtonWithAnimation } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { motion } from 'framer-motion';
import { memo, useCallback, useMemo, useState } from 'react';

import { CopyLinkButton } from '#/components/Actions/CopyLinkButton.js';
import { LikeButton } from '#/components/Actions/LikeButton.js';
import { TakeButton } from '#/components/Actions/TakeButton.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { useOpenPerpsOrder } from '#/components/Perps/hooks/useOpenPerpsOrder.js';
import { toPerpsCoinDisplayName, toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import { resolvePerpsActivityOrderDirection } from '#/components/Perps/perpsDirectionPresentation.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { openAndWaitForCloseComposeModal } from '#/controllers/openComposeModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { buildLtp1PerpTradePayload } from '#/helpers/ltp1/producers/perps.js';
import { toLtp1PerpTradeInput } from '#/helpers/takes/activityTakes.js';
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
    const openPerpsOrder = useOpenPerpsOrder();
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

    // Opens the order form in place, on the side the trader took; the row itself still leads to the market page.
    const [{ loading: handleTradeLoading }, handleTrade] = useAsyncFn(
        () => openPerpsOrder(activity.coin, resolvePerpsActivityOrderDirection(activity)),
        [openPerpsOrder, activity],
    );

    const takeInput = useMemo(() => (FEATURE_FLAGS.takes ? toLtp1PerpTradeInput(activity) : null), [activity]);
    const buildTakePayload = useCallback(async () => {
        if (!takeInput) throw new Error('The perps trade has no LTP-1 context');
        return buildLtp1PerpTradePayload(takeInput);
    }, [takeInput]);

    return (
        <div className={cn('mt-2 flex items-center justify-between gap-2')}>
            <ClickableButton
                className="flex items-center gap-1 rounded-lg !text-[12px] !font-normal !leading-5 !text-warn"
                disabled={handleTradeLoading}
                onClick={handleTrade}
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
                {takeInput ? <TakeButton buildPayload={buildTakePayload} /> : null}
                <div
                    className={cn('flex items-center gap-1 text-sm text-second', {
                        '!text-secondarySuccess': isReposted,
                    })}
                >
                    <Tooltip placement="top" content={<Trans>Repost</Trans>}>
                        <ClickableButton
                            aria-label={t`Repost`}
                            loading={handleMirrorLoading}
                            className="inline-flex size-7 items-center justify-center rounded-full text-second hover:bg-secondarySuccess/[.20] hover:text-secondarySuccess"
                            onClick={handleMirror}
                        >
                            <RepostIcon
                                className={cn('size-5', {
                                    'text-secondarySuccess': isReposted,
                                })}
                            />
                        </ClickableButton>
                    </Tooltip>
                </div>
                <LikeButton type={Source.Perps} data={activity} />

                <MoreActionMenu
                    buttonClassName="!text-second"
                    tooltip={<Trans>Share</Trans>}
                    button={
                        <motion.div
                            onClick={() => captureShareIconClickEvent('Perps')}
                            whileTap={{ scale: 0.9 }}
                            className="inline-flex size-7 items-center justify-center rounded-full hover:bg-link/[0.2] hover:text-link disabled:opacity-60"
                        >
                            <ShareButtonWithAnimation />
                        </motion.div>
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
