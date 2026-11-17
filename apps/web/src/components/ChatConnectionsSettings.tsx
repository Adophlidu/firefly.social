'use client';

import NotionIcon from '@dimensiondev/assets/brands/notion.svg';
import OkxIcon from '@dimensiondev/assets/brands/okx.svg';
import TodoistIcon from '@dimensiondev/assets/brands/todoist.svg';
import TelegramIcon from '@dimensiondev/assets/telegram.svg';
import { IS_PRODUCTION } from '@dimensiondev/constants';
import { Source, SourceInURL } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { KeyIcon } from '@dimensiondev/icons/KeyIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans, useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, type ReactNode, useState } from 'react';

import { CredentialDetail } from '#/components/ChatCredentialsPanel.js';
import { ChatSettingsRow } from '#/components/ChatSettingsRow.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { formatAccountFromConnections } from '#/helpers/formatAccountFromConnections.js';
import { invalidateChatConnectors, useChatConnectors } from '#/hooks/useChatConnectors.js';
import { invalidateChatCredentials, useChatCredentials } from '#/hooks/useChatCredentials.js';
import {
    type ChatConnector,
    connectChatConnector,
    disconnectChatConnector,
} from '#/providers/firefly/agent/ChatConnectorsApi.js';
import type { CredentialProviderInfo } from '#/providers/firefly/agent/ChatCredentialsApi.js';
import { getAllConnections } from '#/providers/firefly/endpoint/getAllConnections.js';
import { startThirdPartyAuth } from '#/services/startThirdPartyAuth.js';

/** One connection, laid out like the Privacy rows: icon and name, then the status or a Connect button. */
function ConnectionRow({
    icon,
    title,
    description,
    action,
}: {
    icon: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    action: ReactNode;
}) {
    return (
        <ChatSettingsRow
            description={description}
            label={
                <span className="flex min-w-0 items-center gap-3">
                    {icon}
                    <span className="truncate">{title}</span>
                </span>
            }
        >
            {action}
        </ChatSettingsRow>
    );
}

function ConnectedMark() {
    return (
        <span className="flex items-center gap-1 text-medium text-success">
            <CheckIcon width={18} height={18} aria-hidden />
            <Trans>Connected</Trans>
        </span>
    );
}

/**
 * The Telegram binding lives on the Firefly account, not in the agent: once
 * bound, the backend bot forwards the user's messages to the same agent, under
 * the same memory and usage.
 */
const TelegramConnection = memo(function TelegramConnection({
    connected,
    failed,
    onRetry,
}: {
    connected: boolean;
    failed: boolean;
    onRetry: () => void;
}) {
    const { t } = useLingui();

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
                failed ? (
                    <ActionButton size="sm" variant="secondary" onClick={onRetry}>
                        <Trans>Retry</Trans>
                    </ActionButton>
                ) : connected ? (
                    <ConnectedMark />
                ) : (
                    <ActionButton
                        size="sm"
                        variant="secondary"
                        aria-label={t`Connect Telegram`}
                        loading={connecting}
                        onClick={connect}
                    >
                        <Trans>Connect</Trans>
                    </ActionButton>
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
                info.provider === 'okx_cex' ? (
                    <OkxIcon width={28} height={28} className="shrink-0" aria-hidden />
                ) : (
                    <GenericConnectionIcon />
                )
            }
            title={info.label}
            action={
                connected ? (
                    <ConnectedMark />
                ) : (
                    <ActionButton
                        size="sm"
                        variant="secondary"
                        aria-label={t`Connect ${info.label}`}
                        onClick={onConnect}
                    >
                        <Trans>Connect</Trans>
                    </ActionButton>
                )
            }
        />
    );
});

function GenericConnectionIcon() {
    return (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-lightBg text-main">
            <KeyIcon width={16} height={16} aria-hidden />
        </span>
    );
}

const CONNECTOR_ICONS: Record<string, typeof NotionIcon> = {
    notion: NotionIcon,
    todoist: TodoistIcon,
};

function ConnectorIcon({ id }: { id: string }) {
    const Icon = CONNECTOR_ICONS[id];
    return Icon ? <Icon width={28} height={28} className="shrink-0" aria-hidden /> : <GenericConnectionIcon />;
}

/**
 * An OAuth connector (Notion, Todoist): connecting opens the provider's consent
 * page in a new tab, whose callback stores the link; the list refetches when the
 * user comes back to this tab.
 */
const ConnectorConnection = memo(function ConnectorConnection({ connector }: { connector: ChatConnector }) {
    const { t } = useLingui();
    const { displayName } = connector;
    const accountName = connector.account?.name;

    const [{ loading: connecting }, connect] = useAsyncFn(async () => {
        // Opened before the await so popup blockers still count it as the click's.
        const tab = window.open('', '_blank');
        try {
            const url = await connectChatConnector(connector.id);
            if (tab) {
                tab.opener = null;
                tab.location.href = url;
            } else {
                window.open(url, '_blank', 'noopener');
            }
        } catch (error) {
            tab?.close();
            enqueueMessageFromError(error, <Trans>Failed to connect {displayName}</Trans>);
        }
    }, [connector.id, displayName]);

    const [{ loading: disconnecting }, disconnect] = useAsyncFn(async () => {
        try {
            await disconnectChatConnector(connector.id);
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to disconnect {displayName}</Trans>);
        } finally {
            invalidateChatConnectors();
        }
    }, [connector.id, displayName]);

    return (
        <ConnectionRow
            icon={<ConnectorIcon id={connector.id} />}
            title={displayName}
            description={connector.connected && accountName ? accountName : undefined}
            action={
                connector.connected ? (
                    <ActionButton
                        size="sm"
                        variant="secondary"
                        aria-label={t`Disconnect ${displayName}`}
                        loading={disconnecting}
                        onClick={disconnect}
                    >
                        <Trans>Disconnect</Trans>
                    </ActionButton>
                ) : (
                    <ActionButton
                        size="sm"
                        variant="secondary"
                        aria-label={t`Connect ${displayName}`}
                        loading={connecting}
                        onClick={connect}
                    >
                        <Trans>Connect</Trans>
                    </ActionButton>
                )
            }
        />
    );
});

/** Telegram is hidden in production for now; preview and local builds still show it. */
const SHOW_TELEGRAM = !IS_PRODUCTION;

/** Everything Firefly AI is connected to: the Telegram bot, third-party API keys and OAuth connectors. */
export const ChatConnectionsSettings = memo(function ChatConnectionsSettings() {
    const { t } = useLingui();
    const { data, error, isLoading, refetch } = useChatCredentials(true);
    const connectors = useChatConnectors();
    const telegram = useQuery({
        queryKey: ['chat-telegram-connection'],
        queryFn: ({ signal }) => getAllConnections(signal),
        enabled: SHOW_TELEGRAM,
        meta: { viewerScoped: true },
    });
    // `null` is the card list; a provider id is that provider's key form.
    const [formProvider, setFormProvider] = useState<string | null>(null);

    const providers = data?.providers ?? [];
    const credentials = data?.credentials ?? [];
    const formInfo = formProvider ? (providers.find((entry) => entry.provider === formProvider) ?? null) : null;

    if (formProvider) {
        return (
            <div className="flex flex-col">
                <div className="-ml-2 flex items-center gap-1">
                    <IconButton icon={ArrowLeftIcon} label={t`Back`} onClick={() => setFormProvider(null)} />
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
                {SHOW_TELEGRAM ? (
                    <Trans>
                        Chat with Firefly AI on Telegram, or connect apps and API keys so it can act for you. Everything
                        here shares your memory and usage.
                    </Trans>
                ) : (
                    <Trans>
                        Connect apps and API keys so Firefly AI can act for you. They share your memory and usage.
                    </Trans>
                )}
            </p>

            {/* One loader for both sources, so the list appears in one piece. */}
            {isLoading || telegram.isLoading || connectors.isLoading ? (
                <div className="flex items-center justify-center py-4">
                    <LoadingIcon className="text-second" />
                </div>
            ) : (
                <div className="flex flex-col divide-y divide-line">
                    {SHOW_TELEGRAM ? (
                        <TelegramConnection
                            connected={!!formatAccountFromConnections(SourceInURL.Telegram, telegram.data)}
                            failed={!!telegram.error}
                            onRetry={() => void telegram.refetch()}
                        />
                    ) : null}
                    {error ? (
                        <ChatSettingsRow label={<Trans>Failed to load API keys.</Trans>}>
                            <ActionButton size="sm" variant="secondary" onClick={() => void refetch()}>
                                <Trans>Retry</Trans>
                            </ActionButton>
                        </ChatSettingsRow>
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
                    {connectors.error ? (
                        <ChatSettingsRow label={<Trans>Failed to load connectors.</Trans>}>
                            <ActionButton size="sm" variant="secondary" onClick={() => void connectors.refetch()}>
                                <Trans>Retry</Trans>
                            </ActionButton>
                        </ChatSettingsRow>
                    ) : (
                        connectors.data?.map((connector) => (
                            <ConnectorConnection key={connector.id} connector={connector} />
                        ))
                    )}
                </div>
            )}
        </div>
    );
});
