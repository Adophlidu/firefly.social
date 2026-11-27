import { type AppRouterProgressInstance, useRouter } from '@bprogress/next';
import { SITE_NAME } from '@dimensiondev/constants/static';
import { SessionType, Source } from '@dimensiondev/enums';
import { FALLBACK_MINIAPP_DARK, FALLBACK_MINIAPP_LIGHT } from '@dimensiondev/ui/fallbackImages';
import { MiniAppCard } from '@dimensiondev/ui/post-links/MiniAppCard';
import type { Context, SetPrimaryButton } from '@farcaster/miniapp-host';
import { memo, useCallback, useMemo, useState } from 'react';
import type { z } from 'zod/v3';

import { frameComposeCast } from '#/components/Frame/V2/frameComposeCast.js';
import { frameSwapToken } from '#/components/Frame/V2/frameSwapToken.js';
import { Link } from '#/components/Link.js';
import { closeFrameViewerModal, openFrameViewerModal } from '#/controllers/openFrameViewerModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { getCurrentProfileFromStorage } from '#/helpers/getCurrentProfileFromStorage.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { resolvePostUrl } from '#/helpers/resolvePostUrl.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import { logger } from '#/libs/Logger.js';
import { RelayConfirmationPopoverRef } from '#/modals/FrameViewerModal/RelayConfirmationPopover.js';
import { createFarcasterFrameHost, type FireflyFrameHost } from '#/providers/frame/createFarcasterFrameHost.js';
import { captureFrameActionEvent } from '#/providers/telemetry/captureFrameActionEvent.js';
import type { Post, Profile } from '#/providers/types/SocialMedia.js';
import type { ProfileSchema } from '#/schemas/ProfileStore.js';
import type { FrameV2 } from '#/types/frame.js';

type StateProfile = z.infer<typeof ProfileSchema>;

function createFrameHost(
    frame: FrameV2,
    post: Post,
    router: AppRouterProgressInstance,
    options?: {
        setPrimaryButton?: SetPrimaryButton;
        profile?: StateProfile | null;
    },
): FireflyFrameHost {
    const profile = options?.profile ?? getCurrentProfileFromStorage(Source.Farcaster);
    const fid = Number.parseInt(profile?.profileId ?? '0', 10);
    const context = {
        user: {
            fid,
            username: profile?.handle,
            displayName: profile?.displayName,
            pfpUrl: profile?.pfp,
            location: {
                placeId: 'firefly',
                description: SITE_NAME,
            },
        },
        location: {
            type: 'cast_embed',
            embed: resolvePostUrl(post.source, post.postId),
            cast: {
                author: {
                    fid: Number.parseInt(post.author.profileId, 10),
                    username: post.author.handle,
                    displayName: post.author.displayName,
                    pfpUrl: post.author.pfp,
                },
                hash: post.postId,
                parentFid: post.parentAuthor?.profileId as number | undefined,
                parentHash: post.parentPostId,
                text: post.metadata.content?.content ?? '',
                embeds: post.metadata.content?.oembedUrls ?? [],
                channelKey: post.parentChannelKey,
                timestamp: post.timestamp,
                mentions: post.mentions?.map((mention) => ({
                    fid: Number.parseInt(mention.profileId, 10),
                })),
            },
        },
        client: {
            added: false,
            clientFid: fid,
        },
    } satisfies Context.MiniAppContext;

    const frameHost = createFarcasterFrameHost(context, {
        frame: () => frame,
        ready: (options) => {
            logger.debug('[frame host]: ready options', JSON.stringify(options));
            return openFrameViewerModal({
                ready: true,
                frame,
                frameHost,
            });
        },
        signIn: async (options) => {
            logger.debug('[frame host]: signIn options', JSON.stringify(options));
            const signature = await RelayConfirmationPopoverRef.openAndWaitForClose({
                fid: context.client.clientFid,
                frame,
                options,
            });
            logger.debug('[frame host]: signIn result', JSON.stringify(signature));
            return signature;
        },
        close: () => {
            logger.debug('[frame host]: close');
            closeFrameViewerModal();
        },
        setPrimaryButton: options?.setPrimaryButton,
        viewCast: (hash) => {
            logger.debug('[frame host]: viewCast', hash);
            router.push(`/post/farcaster/${hash}`);
        },
        viewProfile: (profile: Profile) => {
            logger.debug('[frame host]: viewProfile', profile);
            router.push(`/profile/farcaster/${profile.handle}/feed`);
        },
        openMiniApps: (frame: FrameV2) => {
            logger.debug('[frame host]: openMiniApps', frame);
            openFrameViewerModal({
                ready: false,
                frame,
                frameHost: createFrameHost(frame, post, router, { profile }),
            });
        },
        composeCast: frameComposeCast,
        swapToken: frameSwapToken,
    });

    return frameHost;
}

interface CardProps {
    post: Post;
    frame: FrameV2;
}

/** Returns the click handler that launches a mini app in the viewer modal, gated by Farcaster login. */
export function useOpenMiniApp(post: Post, frame: FrameV2, setPrimaryButton?: SetPrimaryButton) {
    const router = useRouter();

    const frameHost = useMemo(() => {
        return createFrameHost(frame, post, router, {
            setPrimaryButton,
            profile: getCurrentProfileFromStorage(Source.Farcaster),
        });
    }, [frame, post, router, setPrimaryButton]);

    return useCallback(() => {
        const session = getSessionFromStorage(SessionType.Farcaster);
        if (!session) {
            openLoginModalWithGuard({
                source: Source.Farcaster,
            });
            return;
        }

        captureFrameActionEvent('click', frame);

        openFrameViewerModal({
            ready: false,
            frame,
            frameHost,
        });
    }, [frame, frameHost]);
}

export const Card = memo<CardProps>(function Card({ post, frame }) {
    const isDarkMode = useIsDarkMode();

    const [primaryButton, setPrimaryButton] = useState<Parameters<SetPrimaryButton>[0] | null>(null);
    const onClick = useOpenMiniApp(post, frame, setPrimaryButton);

    return (
        <MiniAppCard
            frame={frame}
            primaryButton={primaryButton}
            onOpen={onClick}
            fallbackSrc={isDarkMode ? FALLBACK_MINIAPP_DARK : FALLBACK_MINIAPP_LIGHT}
            LinkComponent={Link}
        />
    );
});
