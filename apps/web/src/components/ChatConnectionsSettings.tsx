'use client';

import TelegramIcon from '@dimensiondev/assets/telegram.svg';
import { Source, SourceInURL } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { KeyIcon } from '@dimensiondev/icons/KeyIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans, useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, type ReactNode, useState } from 'react';

import { CredentialDetail } from '#/components/ChatCredentialsPanel.js';
import { openAndWaitForCloseDisconnectFireflyAccountModal } from '#/controllers/openDisconnectFireflyAccountModal.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { formatAccountFromConnections } from '#/helpers/formatAccountFromConnections.js';
import { invalidateChatCredentials, useChatCredentials } from '#/hooks/useChatCredentials.js';
import {
    type CredentialProviderInfo,
    deleteChatCredential,
    type StoredCredential,
} from '#/providers/firefly/agent/ChatCredentialsApi.js';
import { getAllConnections } from '#/providers/firefly/endpoint/getAllConnections.js';
import { formatThirdPartyProfileName } from '#/providers/lens/formatThirdPartyProfileName.js';
import { startThirdPartyAuth } from '#/services/startThirdPartyAuth.js';

/** One connection: icon, name and status on the left, the action on the right. */
function ConnectionCard({
    icon,
    title,
    status,
    action,
}: {
    icon: ReactNode;
    title: ReactNode;
    status: ReactNode;
    action: ReactNode;
}) {
    return (
        <div className="flex items-center gap-3 rounded-lg border border-line px-3 py-2">
            {icon}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-medium font-bold text-main">{title}</span>
                {status}
            </div>
            {action}
        </div>
    );
}

/**
 * The Telegram binding lives on the Firefly account, not in the agent: once
 * bound, the backend bot forwards the user's messages to the same agent, under
 * the same memory and usage.
 */
const TelegramConnection = memo(function TelegramConnection() {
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
        <ConnectionCard
            icon={<TelegramIcon width={40} height={40} className="shrink-0" />}
            title={<Trans>Telegram</Trans>}
            status={
                isLoading ? null : account ? (
                    <span className="truncate text-sm text-second">{formatThirdPartyProfileName(account.profile)}</span>
                ) : error ? (
                    <span className="text-sm text-danger">
                        <Trans>Failed to load the connection.</Trans>
                    </span>
                ) : (
                    <span className="text-sm text-second">
                        <Trans>Not connected</Trans>
                    </span>
                )
            }
            action={
                isLoading ? (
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
                )
            }
        />
    );
});

/** An API key provider (e.g. OKX): connecting opens its key form, disconnecting revokes the key right away. */
const CredentialConnection = memo(function CredentialConnection({
    info,
    existing,
    onConnect,
}: {
    info: CredentialProviderInfo;
    existing: StoredCredential | null;
    onConnect: () => void;
}) {
    const [{ loading: disconnecting }, disconnect] = useAsyncFn(async () => {
        try {
            await deleteChatCredential(info.provider);
            invalidateChatCredentials();
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Could not disconnect. Try again.</Trans>);
        }
    }, [info.provider]);

    // Stored fields come back masked, so the first one is safe to show.
    const maskedKey = existing ? Object.values(existing.fields)[0] : undefined;

    return (
        <ConnectionCard
            icon={
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lightBg text-main">
                    <KeyIcon width={20} height={20} aria-hidden />
                </span>
            }
            title={info.label}
            status={
                <span className="truncate text-sm text-second">
                    {existing ? (maskedKey ?? <Trans>Connected</Trans>) : <Trans>Not connected</Trans>}
                </span>
            }
            action={
                existing ? (
                    <ActionButton size="sm" variant="secondary" loading={disconnecting} onClick={disconnect}>
                        <Trans>Disconnect</Trans>
                    </ActionButton>
                ) : (
                    <ActionButton size="sm" onClick={onConnect}>
                        <Trans>Connect</Trans>
                    </ActionButton>
                )
            }
        />
    );
});

/** Everything Firefly AI is connected to: the Telegram bot and third-party API keys. */
export const ChatConnectionsSettings = memo(function ChatConnectionsSettings() {
    const { t } = useLingui();
    const { data, error, isLoading, refetch } = useChatCredentials(true);
    // `null` is the card list; a provider id is that provider's key form.
    const [formProvider, setFormProvider] = useState<string | null>(null);

    const providers = data?.providers ?? [];
    const credentials = data?.credentials ?? [];
    const formInfo = formProvider ? (providers.find((entry) => entry.provider === formProvider) ?? null) : null;

    if (formProvider) {
        return (
            <div className="flex flex-col">
                <div className="flex items-center gap-2">
                    <IconButton
                        icon={ChevronLeftIcon}
                        label={t`Back`}
                        className="-ml-1.5 text-main"
                        onClick={() => setFormProvider(null)}
                    />
                    <h3 className="text-base font-bold text-main">{formInfo?.label}</h3>
                </div>
                <div className="mt-3 flex flex-col">
                    <CredentialDetail
                        info={formInfo}
                        existing={null}
                        onDone={() => {
                            invalidateChatCredentials();
                            setFormProvider(null);
                        }}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col">
            <h3 className="text-base font-bold text-main">
                <Trans>Connections</Trans>
            </h3>
            <p className="pt-1 text-sm text-second">
                <Trans>
                    Chat with Firefly AI on Telegram, or connect API keys so it can act for you. Everything here shares
                    your memory and usage.
                </Trans>
            </p>

            <div className="mt-4 flex flex-col gap-3">
                <TelegramConnection />
                {isLoading ? (
                    <div className="flex items-center justify-center py-4">
                        <LoadingIcon className="text-second" />
                    </div>
                ) : error ? (
                    <div className="flex items-center justify-between gap-3 py-2">
                        <span className="text-sm text-danger">
                            <Trans>Failed to load API keys.</Trans>
                        </span>
                        <ActionButton size="sm" variant="secondary" onClick={() => void refetch()}>
                            <Trans>Retry</Trans>
                        </ActionButton>
                    </div>
                ) : (
                    providers.map((info) => (
                        <CredentialConnection
                            key={info.provider}
                            info={info}
                            existing={credentials.find((entry) => entry.provider === info.provider) ?? null}
                            onConnect={() => setFormProvider(info.provider)}
                        />
                    ))
                )}
            </div>
        </div>
    );
});
