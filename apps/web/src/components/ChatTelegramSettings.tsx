'use client';

import TelegramIcon from '@dimensiondev/assets/telegram.svg';
import { Source, SourceInURL } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { openAndWaitForCloseDisconnectFireflyAccountModal } from '#/controllers/openDisconnectFireflyAccountModal.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { formatAccountFromConnections } from '#/helpers/formatAccountFromConnections.js';
import { getAllConnections } from '#/providers/firefly/endpoint/getAllConnections.js';
import { formatThirdPartyProfileName } from '#/providers/lens/formatThirdPartyProfileName.js';
import { startThirdPartyAuth } from '#/services/startThirdPartyAuth.js';

/**
 * The Telegram binding lives on the Firefly account, not in the agent: once
 * bound, the backend bot forwards the user's messages to the same agent, under
 * the same memory and usage.
 */
export const ChatTelegramSettings = memo(function ChatTelegramSettings() {
    const { data, error, isLoading, refetch } = useQuery({
        queryKey: ['chat-telegram-connection'],
        queryFn: ({ signal }) => getAllConnections(signal),
        meta: { viewerScoped: true },
    });
    const account = formatAccountFromConnections(SourceInURL.Telegram, data);

    const [{ loading: connecting }, connect] = useAsyncFn(async () => {
        try {
            // The bot login leaves the page; come back to this chat afterwards.
            await startThirdPartyAuth(Source.Telegram, { returnPath: `${location.pathname}${location.search}` });
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to connect Telegram</Trans>);
        }
    }, []);

    const [{ loading: disconnecting }, disconnect] = useAsyncFn(async () => {
        if (!account) return;
        await openAndWaitForCloseDisconnectFireflyAccountModal({ account });
        await refetch();
    }, [account, refetch]);

    return (
        <div className="flex flex-col">
            <h3 className="text-base font-bold text-main">
                <Trans>Telegram</Trans>
            </h3>
            <p className="pt-1 text-sm text-second">
                <Trans>
                    Connect Telegram to chat with Firefly AI there. Telegram and web share your memory and usage, but
                    keep separate conversations.
                </Trans>
            </p>

            <div className="mt-4 flex items-center gap-3 rounded-lg border border-line px-3 py-2">
                <TelegramIcon width={40} height={40} className="shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-medium font-bold text-main">
                        <Trans>Telegram</Trans>
                    </span>
                    {isLoading ? null : account ? (
                        <span className="truncate text-sm text-second">
                            {formatThirdPartyProfileName(account.profile)}
                        </span>
                    ) : error ? (
                        <span className="text-sm text-danger">
                            <Trans>Failed to load the connection.</Trans>
                        </span>
                    ) : (
                        <span className="text-sm text-second">
                            <Trans>Not connected</Trans>
                        </span>
                    )}
                </div>
                {isLoading ? (
                    <LoadingIcon className="text-second" />
                ) : error ? (
                    <ActionButton size="sm" variant="secondary" onClick={() => void refetch()}>
                        <Trans>Retry</Trans>
                    </ActionButton>
                ) : account ? (
                    <ActionButton size="sm" variant="secondary" loading={disconnecting} onClick={disconnect}>
                        <Trans>Disconnect</Trans>
                    </ActionButton>
                ) : (
                    <ActionButton size="sm" loading={connecting} onClick={connect}>
                        <Trans>Connect</Trans>
                    </ActionButton>
                )}
            </div>
        </div>
    );
});
