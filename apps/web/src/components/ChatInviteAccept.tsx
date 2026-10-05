'use client';

import { useRouter } from '@bprogress/next';
import { Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { queryClient } from '#/configs/queryClient.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { canInviteToChat } from '#/helpers/chatInvites.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { useCurrentFireflyAccountUID } from '#/hooks/useCurrentFireflyAccountUID.js';
import { useCurrentProfile } from '#/hooks/useCurrentProfile.js';
import { CHAT_ACCESS_QUERY_KEY } from '#/hooks/useIsChatWhitelisted.js';
import { acceptChatInvite } from '#/libs/ChatAccessApi.js';

interface ChatInviteAcceptProps {
    inviterUid: string;
}

export const ChatInviteAccept = memo(function ChatInviteAccept({ inviterUid }: ChatInviteAcceptProps) {
    const { t } = useLingui();
    const router = useRouter();
    const fireflyUID = useCurrentFireflyAccountUID();
    const farcasterProfile = useCurrentProfile(Source.Farcaster);

    const [{ loading }, accept] = useAsyncFn(async () => {
        if (!fireflyUID) return;
        try {
            await acceptChatInvite(inviterUid, farcasterProfile?.profileId);
            queryClient.setQueryData([CHAT_ACCESS_QUERY_KEY, fireflyUID], true);
            router.replace('/chat');
        } catch (error) {
            enqueueErrorMessage(t`Failed to accept the invitation.`, { error });
        }
    }, [fireflyUID, inviterUid, farcasterProfile?.profileId, router, t]);

    if (!canInviteToChat(inviterUid)) {
        return <NoResultsFallback message={<Trans>This invitation link is invalid.</Trans>} />;
    }

    return (
        <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center">
            <div className="flex flex-col gap-2">
                <h1 className="text-xl font-bold text-main">
                    <Trans>You&apos;re invited to Firefly Chat</Trans>
                </h1>
                <p className="text-sm text-second">
                    <Trans>Accept the invitation to start chatting with Firefly AI.</Trans>
                </p>
            </div>
            {fireflyUID ? (
                <ActionButton className="w-full flex-none" loading={loading} onClick={accept}>
                    <Trans>Accept invitation</Trans>
                </ActionButton>
            ) : (
                <ActionButton className="w-full flex-none" onClick={() => openLoginModalWithGuard()}>
                    <Trans>Sign in to accept</Trans>
                </ActionButton>
            )}
        </div>
    );
});
