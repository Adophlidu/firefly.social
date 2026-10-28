'use client';

import TelegramIcon from '@dimensiondev/assets/telegram.svg';
import { Source, SourceInURL } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { KeyIcon } from '@dimensiondev/icons/KeyIcon';
import { LinkIcon } from '@dimensiondev/icons/LinkIcon';
import { RefreshIcon } from '@dimensiondev/icons/RefreshIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans, useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, type ReactNode, useState } from 'react';

import { CredentialDetail } from '#/components/ChatCredentialsPanel.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { formatAccountFromConnections } from '#/helpers/formatAccountFromConnections.js';
import { invalidateChatCredentials, useChatCredentials } from '#/hooks/useChatCredentials.js';
import { type CredentialProviderInfo } from '#/providers/firefly/agent/ChatCredentialsApi.js';
import { getAllConnections } from '#/providers/firefly/endpoint/getAllConnections.js';
import { startThirdPartyAuth } from '#/services/startThirdPartyAuth.js';

/** One connection row, styled like a memory: icon, name, then a check once connected or the action. */
function ConnectionRow({ icon, title, action }: { icon: ReactNode; title: ReactNode; action: ReactNode }) {
    return (
        <li className="-mx-3 flex min-h-12 items-center gap-3 rounded-xl px-3 py-1.5 hover:bg-lightBg">
            {icon}
            <span className="min-w-0 flex-1 truncate text-medium text-main">{title}</span>
            <div className="flex shrink-0 items-center">{action}</div>
        </li>
    );
}

function ConnectedMark() {
    const { t } = useLingui();
    return (
        <span className="flex size-8 items-center justify-center text-success" role="img" aria-label={t`Connected`}>
            <CheckIcon width={20} height={20} aria-hidden />
        </span>
    );
}

/**
 * The Telegram binding lives on the Firefly account, not in the agent: once
 * bound, the backend bot forwards the user's messages to the same agent, under
 * the same memory and usage.
 */
const TelegramConnection = memo(function TelegramConnection() {
    const { t } = useLingui();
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

    return (
        <ConnectionRow
            icon={<TelegramIcon width={28} height={28} className="shrink-0" />}
            title={<Trans>Telegram</Trans>}
            action={
                isLoading ? (
                    <LoadingIcon className="text-second" />
                ) : error ? (
                    <IconButton
                        icon={RefreshIcon}
                        label={t`Retry`}
                        className="text-second"
                        onClick={() => void refetch()}
                    />
                ) : account ? (
                    <ConnectedMark />
                ) : (
                    <IconButton
                        icon={LinkIcon}
                        label={t`Connect Telegram`}
                        className="text-second"
                        loading={connecting}
                        onClick={connect}
                    />
                )
            }
        />
    );
});

/** An API key provider (e.g. OKX): connecting opens its key form. */
const CredentialConnection = memo(function CredentialConnection({
    info,
    connected,
    onConnect,
}: {
    info: CredentialProviderInfo;
    connected: boolean;
    onConnect: () => void;
}) {
    const { t } = useLingui();

    return (
        <ConnectionRow
            icon={
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-lightBg text-main">
                    <KeyIcon width={16} height={16} aria-hidden />
                </span>
            }
            title={info.label}
            action={
                connected ? (
                    <ConnectedMark />
                ) : (
                    <IconButton
                        icon={LinkIcon}
                        label={t`Connect ${info.label}`}
                        className="text-second"
                        onClick={onConnect}
                    />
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

            <ul className="flex flex-col gap-0.5 pt-2">
                <TelegramConnection />
                {isLoading ? (
                    <li className="flex items-center justify-center py-4">
                        <LoadingIcon className="text-second" />
                    </li>
                ) : error ? (
                    <li className="flex items-center justify-between gap-3 py-2">
                        <span className="text-sm text-danger">
                            <Trans>Failed to load API keys.</Trans>
                        </span>
                        <ActionButton size="sm" variant="secondary" onClick={() => void refetch()}>
                            <Trans>Retry</Trans>
                        </ActionButton>
                    </li>
                ) : (
                    providers.map((info) => (
                        <CredentialConnection
                            key={info.provider}
                            info={info}
                            connected={credentials.some((entry) => entry.provider === info.provider)}
                            onConnect={() => setFormProvider(info.provider)}
                        />
                    ))
                )}
            </ul>
        </div>
    );
});
