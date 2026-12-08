'use client';

import { ENABLED_RP_SOURCES, SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import { RP_HASH_TAG } from '@dimensiondev/constants/static';
import { CharTag, FileMimeType } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { RedPacketIcon } from '@dimensiondev/icons/RedPacketIcon';
import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { fetchImageAsPNG } from '@dimensiondev/utils/fetchImageAsPNG';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';
import urlcat from 'urlcat';
import { lens, polygon } from 'viem/chains';
import { useChainId, useSwitchChain } from 'wagmi';

import { useSetEditorContent } from '#/components/Compose/hooks/useSetEditorContent.js';
import { openAndWaitForCloseRedPacketModal } from '#/controllers/openRedPacketModal.js';
import { getCompositePost } from '#/helpers/getCompositePost.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { createLocalMediaObject } from '#/helpers/resolveMediaObjectUrl.js';
import { resolveSourcesName } from '#/helpers/resolveSourceName.js';
import { addSharerParam } from '#/helpers/sharerUrl.js';
import { useWalletAccountAll } from '#/hooks/useAccountByNetwork.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { captureRedPacketClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import type { Chars } from '#/types/chars.js';

interface RedPacketActionProps extends ClickableButtonProps {}

export const RedPacketAction = memo<RedPacketActionProps>(function RedPacketAction({ disabled = false }) {
    const { availableSources } = useCompositePost();
    const { ethereum, solana } = useWalletAccountAll();
    const chainId = useChainId();
    const { switchChainAsync } = useSwitchChain();
    const setEditorContent = useSetEditorContent();
    const profilesAll = useCurrentProfilesAll();
    const ffid = useCurrentFireflyAccountUID();
    const { cursor, updateChars, addImage, updateIsBusy } = useComposeStateStore();

    const promoteLink = useMemo(() => {
        const preferSource = SORTED_SOCIAL_SOURCES.find((x) => availableSources.includes(x) && profilesAll[x]);
        if (!preferSource) return SITE_URL;
        const preferProfile = profilesAll[preferSource]!;
        const baseUrl = urlcat(location.origin, getProfileUrl(preferProfile));
        return addSharerParam(baseUrl, ffid);
    }, [profilesAll, availableSources, ffid]);

    const [{ loading }, openRedPacketComposeDialog] = useAsyncFn(async () => {
        if (!ethereum.address && !solana.address) {
            ethereum.connect();
            return;
        }
        // rp does not support lens chain
        if (ethereum.address && chainId === lens.id) {
            await switchChainAsync({ chainId: polygon.id });
        }
        captureRedPacketClickEvent();

        const result = await openAndWaitForCloseRedPacketModal();
        if (result) {
            const compositePost = getCompositePost(cursor);
            const firstChar = compositePost?.chars[0];
            const hasRpTag =
                firstChar &&
                typeof firstChar !== 'string' &&
                'tag' in firstChar &&
                firstChar.tag === CharTag.FIREFLY_RP;
            const hasRpImage = compositePost?.images.some((image) => image.isRpPayloadImage);

            if (hasRpTag && hasRpImage) return;

            updateIsBusy(true);

            try {
                const coverBlob = await fetchImageAsPNG(result, true);

                if (!hasRpTag) {
                    const chars: Chars = [
                        {
                            tag: CharTag.FIREFLY_RP,
                            content: RP_HASH_TAG,
                            visible: false,
                        },
                        ...(compositePost ? compositePost.chars : []),
                        t`Check out my LuckyDrop 🧧💰✨ on Firefly mobile app or desktop!`,
                        {
                            tag: CharTag.PROMOTE_LINK,
                            content: promoteLink,
                            visible: false,
                            sortNo: 5,
                        },
                    ];
                    updateChars(chars);
                    setEditorContent(chars);
                }

                addImage(
                    createLocalMediaObject(new File([coverBlob], 'image.png', { type: FileMimeType.PNG }), true),
                    0,
                );
            } finally {
                updateIsBusy(false);
            }
        }
    }, [
        ethereum,
        solana.address,
        chainId,
        switchChainAsync,
        promoteLink,
        setEditorContent,
        cursor,
        updateChars,
        addImage,
        updateIsBusy,
    ]);

    const invalidSources = availableSources.filter((x) => !ENABLED_RP_SOURCES.includes(x));
    const rpDisabled = disabled || !!invalidSources.length || !availableSources.length;

    const content = (
        <ClickableButton
            aria-label={t`Lucky Drop`}
            aria-disabled={rpDisabled}
            className={cn('size-5 text-second', {
                'cursor-wait opacity-50': loading,
                'cursor-not-allowed opacity-50': !loading && rpDisabled,
                'cursor-pointer': !loading && !rpDisabled,
            })}
            onClick={() => {
                if (rpDisabled) return;
                openRedPacketComposeDialog();
            }}
        >
            <RedPacketIcon className="size-5" />
        </ClickableButton>
    );

    return (
        <Tooltip
            placement="top"
            content={
                invalidSources.length ? (
                    <Trans>Lucky drop for {resolveSourcesName(invalidSources)} is coming soon.</Trans>
                ) : (
                    <Trans>Lucky Drop</Trans>
                )
            }
        >
            {content}
        </Tooltip>
    );
});
