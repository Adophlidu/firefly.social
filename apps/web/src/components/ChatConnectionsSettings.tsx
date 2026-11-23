'use client';

import NotionIcon from '@dimensiondev/assets/brands/notion.svg';
import OkxIcon from '@dimensiondev/assets/brands/okx.svg';
import TodoistIcon from '@dimensiondev/assets/brands/todoist.svg';
import TelegramIcon from '@dimensiondev/assets/telegram-round.svg';
import { IS_PRODUCTION } from '@dimensiondev/constants';
import { Source, SourceInURL } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { KeyIcon } from '@dimensiondev/icons/KeyIcon';
import { LinkIcon } from '@dimensiondev/icons/LinkIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { cn } from '@dimensiondev/utils/cn';
import { MenuItem } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { Fragment, type FunctionComponent, memo, type ReactNode, type SVGAttributes, useState } from 'react';

import { CredentialDetail } from '#/components/ChatCredentialsPanel.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { formatAccountFromConnections } from '#/helpers/formatAccountFromConnections.js';
import { invalidateChatConnectors, useChatConnectors } from '#/hooks/useChatConnectors.js';
import { invalidateChatCredentials, useChatCredentials } from '#/hooks/useChatCredentials.js';
import {
    type ChatConnector,
    connectChatConnector,
    disconnectChatConnector,
} from '#/providers/firefly/agent/ChatConnectorsApi.js';
import {
    type CredentialProviderInfo,
    deleteChatCredential,
    type StoredCredential,
} from '#/providers/firefly/agent/ChatCredentialsApi.js';
import { getAllConnections } from '#/providers/firefly/endpoint/getAllConnections.js';
import { startThirdPartyAuth } from '#/services/startThirdPartyAuth.js';

/** Telegram is hidden in production for now; preview and local builds still show it. */
const SHOW_TELEGRAM = !IS_PRODUCTION;

/** Brand marks in this list share one size so the row logos line up. */
const CONNECTION_ICON_SIZE = 32;
const connectionIconClassName = 'size-8 shrink-0';

const CONNECTOR_ICONS: Record<string, FunctionComponent<SVGAttributes<SVGElement>>> = {
    notion: NotionIcon,
    todoist: TodoistIcon,
};

function ConnectionBrandIcon({ Icon }: { Icon: FunctionComponent<SVGAttributes<SVGElement>> }) {
    return (
        <Icon
            width={CONNECTION_ICON_SIZE}
            height={CONNECTION_ICON_SIZE}
            className={connectionIconClassName}
            aria-hidden
        />
    );
}

function GenericConnectionIcon() {
    return (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-lightBg text-main">
            <KeyIcon width={16} height={16} aria-hidden />
        </span>
    );
}

function ConnectorIcon({ id }: { id: string }) {
    const Icon = CONNECTOR_ICONS[id];
    return Icon ? <ConnectionBrandIcon Icon={Icon} /> : <GenericConnectionIcon />;
}

/** Joins a row's type and detail the way the subtitle reads: `Connector · Acme`. */
function subtitle(kind: ReactNode, detail?: ReactNode) {
    return detail ? (
        <>
            {kind}
            <span aria-hidden> · </span>
            {detail}
        </>
    ) : (
        kind
    );
}

/** One integration: logo, name over a `type · detail` line, then a menu or a Connect button. */
function IntegrationRow({
    icon,
    title,
    description,
    trailing,
}: {
    icon: ReactNode;
    title: ReactNode;
    description: ReactNode;
    trailing?: ReactNode;
}) {
    return (
        <li className="group flex items-center gap-3">
            {icon}
            {/* The divider runs under the text only, so the logos stand clear of it. */}
            <div className="flex min-w-0 flex-1 items-center gap-3 border-b border-line py-3 group-last:border-b-0">
                <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-medium font-bold text-main">{title}</span>
                    <span className="truncate text-sm text-second">{description}</span>
                </div>
                {trailing ? <div className="flex shrink-0 items-center">{trailing}</div> : null}
            </div>
        </li>
    );
}

/** The `⋯` menu on an active row; each child is one action. */
function RowMenu({ label, children }: { label: string; children: ReactNode }) {
    return (
        <MoreActionMenu
            button={<MoreIcon width={20} height={20} className="text-second" />}
            buttonProps={{
                'aria-label': label,
                className: 'flex size-8 items-center justify-center rounded-lg hover:bg-bg data-[open]:bg-bg',
            }}
        >
            <MenuGroup className="mt-1 min-w-40">{children}</MenuGroup>
        </MoreActionMenu>
    );
}

function MenuAction({ danger, onClick, children }: { danger?: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <MenuItem>
            {({ close }) => (
                <MenuButton
                    onClick={() => {
                        close();
                        onClick();
                    }}
                >
                    <span className={cn('text-medium font-bold', danger ? 'text-danger' : 'text-main')}>
                        {children}
                    </span>
                </MenuButton>
            )}
        </MenuItem>
    );
}

/**
 * The Telegram binding lives on the Firefly account, not in the agent: once
 * bound, the backend bot forwards the user's messages to the same agent, under
 * the same memory and usage. It is unbound from the account, so no menu here.
 */
const TelegramRow = memo(function TelegramRow({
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
        <IntegrationRow
            icon={<ConnectionBrandIcon Icon={TelegramIcon} />}
            title={<Trans>Telegram</Trans>}
            description={failed ? <Trans>Failed to load status.</Trans> : <Trans>Chat app</Trans>}
            trailing={
                failed ? (
                    <ActionButton size="sm" variant="secondary" onClick={onRetry}>
                        <Trans>Retry</Trans>
                    </ActionButton>
                ) : connected ? null : (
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
const CredentialRow = memo(function CredentialRow({
    info,
    stored,
    onOpen,
}: {
    info: CredentialProviderInfo;
    stored: StoredCredential | undefined;
    onOpen: () => void;
}) {
    const { t } = useLingui();
    const { label } = info;

    const [{ loading: disconnecting }, disconnect] = useAsyncFn(async () => {
        try {
            await deleteChatCredential(info.provider);
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to disconnect {label}</Trans>);
        } finally {
            invalidateChatCredentials();
        }
    }, [info.provider, label]);

    return (
        <IntegrationRow
            icon={info.provider === 'okx_cex' ? <ConnectionBrandIcon Icon={OkxIcon} /> : <GenericConnectionIcon />}
            title={label}
            description={subtitle(<Trans>API key</Trans>, stored?.fields.key)}
            trailing={
                stored ? (
                    disconnecting ? (
                        <LoadingIcon className="text-second" />
                    ) : (
                        <RowMenu label={t`More actions for ${label}`}>
                            <MenuAction onClick={onOpen}>
                                <Trans>View key</Trans>
                            </MenuAction>
                            <MenuAction danger onClick={disconnect}>
                                <Trans>Disconnect</Trans>
                            </MenuAction>
                        </RowMenu>
                    )
                ) : (
                    <ActionButton size="sm" variant="secondary" aria-label={t`Connect ${label}`} onClick={onOpen}>
                        <Trans>Connect</Trans>
                    </ActionButton>
                )
            }
        />
    );
});

/**
 * An OAuth connector (Notion, Todoist): connecting opens the provider's consent
 * page in a new tab, whose callback stores the link; the list refetches when the
 * user comes back to this tab.
 */
const ConnectorRow = memo(function ConnectorRow({ connector }: { connector: ChatConnector }) {
    const { t } = useLingui();
    const { displayName } = connector;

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
        <IntegrationRow
            icon={<ConnectorIcon id={connector.id} />}
            title={displayName}
            description={subtitle(<Trans>Connector</Trans>, connector.connected ? connector.account?.name : undefined)}
            trailing={
                connector.connected ? (
                    disconnecting ? (
                        <LoadingIcon className="text-second" />
                    ) : (
                        <RowMenu label={t`More actions for ${displayName}`}>
                            <MenuAction danger onClick={disconnect}>
                                <Trans>Disconnect</Trans>
                            </MenuAction>
                        </RowMenu>
                    )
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

function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
    return (
        <section className="flex flex-col pt-5">
            <h4 className="text-medium font-bold text-main">{title}</h4>
            <ul className="flex flex-col pt-1">{children}</ul>
        </section>
    );
}

interface Entry {
    key: string;
    active: boolean;
    row: ReactNode;
}

/** Everything Firefly AI is connected to: the Telegram bot, third-party API keys and OAuth connectors. */
export const ChatConnectionsSettings = memo(function ChatConnectionsSettings() {
    const { t } = useLingui();
    const credentials = useChatCredentials(true);
    const connectors = useChatConnectors();
    const telegram = useQuery({
        queryKey: ['chat-telegram-connection'],
        queryFn: ({ signal }) => getAllConnections(signal),
        enabled: SHOW_TELEGRAM,
        meta: { viewerScoped: true },
    });
    // `null` is the list; a provider id is that provider's key view or form.
    const [formProvider, setFormProvider] = useState<string | null>(null);

    const providers = credentials.data?.providers ?? [];
    const stored = credentials.data?.credentials ?? [];

    if (formProvider) {
        const formInfo = providers.find((entry) => entry.provider === formProvider) ?? null;
        return (
            <div className="flex flex-col">
                <div className="-ml-2 flex items-center gap-1">
                    <IconButton icon={ArrowLeftIcon} label={t`Back`} onClick={() => setFormProvider(null)} />
                    <h3 className="text-base font-bold text-main">{formInfo?.label}</h3>
                </div>
                <div className="mt-3 flex flex-col">
                    <CredentialDetail
                        info={formInfo}
                        existing={stored.find((entry) => entry.provider === formProvider) ?? null}
                        onDone={() => {
                            invalidateChatCredentials();
                            setFormProvider(null);
                        }}
                    />
                </div>
            </div>
        );
    }

    const loading = credentials.isLoading || telegram.isLoading || connectors.isLoading;

    const entries: Entry[] = [];
    if (SHOW_TELEGRAM) {
        const connected = !!formatAccountFromConnections(SourceInURL.Telegram, telegram.data);
        entries.push({
            key: 'telegram',
            active: connected,
            row: (
                <TelegramRow connected={connected} failed={!!telegram.error} onRetry={() => void telegram.refetch()} />
            ),
        });
    }

    for (const info of providers) {
        const credential = stored.find((entry) => entry.provider === info.provider);
        entries.push({
            key: `credential:${info.provider}`,
            active: !!credential,
            row: <CredentialRow info={info} stored={credential} onOpen={() => setFormProvider(info.provider)} />,
        });
    }

    for (const connector of connectors.data ?? []) {
        entries.push({
            key: `connector:${connector.id}`,
            active: connector.connected,
            row: <ConnectorRow connector={connector} />,
        });
    }

    const active = entries.filter((entry) => entry.active);
    const inactive = entries.filter((entry) => !entry.active);

    const failures = [
        credentials.error ? { key: 'credentials', retry: () => void credentials.refetch() } : null,
        connectors.error ? { key: 'connectors', retry: () => void connectors.refetch() } : null,
    ].filter((entry) => entry !== null);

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

            {/* One loader for every source, so the list appears in one piece. */}
            {loading ? (
                <div className="flex items-center justify-center py-6">
                    <LoadingIcon className="text-second" />
                </div>
            ) : (
                <>
                    {active.length ? (
                        <Section title={<Trans>Connected</Trans>}>
                            {active.map((entry) => (
                                <Fragment key={entry.key}>{entry.row}</Fragment>
                            ))}
                        </Section>
                    ) : null}
                    {inactive.length ? (
                        <Section title={<Trans>Not connected</Trans>}>
                            {inactive.map((entry) => (
                                <Fragment key={entry.key}>{entry.row}</Fragment>
                            ))}
                        </Section>
                    ) : null}
                    {!entries.length && !failures.length ? (
                        <NoResultsFallback
                            size="md"
                            icon={<LinkIcon />}
                            message={<Trans>No connections available.</Trans>}
                        />
                    ) : null}
                    {failures.map((failure) => (
                        <div key={failure.key} className="flex items-center justify-between gap-4 pt-4">
                            <span className="text-sm text-second">
                                {failure.key === 'credentials' ? (
                                    <Trans>Failed to load API keys.</Trans>
                                ) : (
                                    <Trans>Failed to load connectors.</Trans>
                                )}
                            </span>
                            <ActionButton size="sm" variant="secondary" onClick={failure.retry}>
                                <Trans>Retry</Trans>
                            </ActionButton>
                        </div>
                    ))}
                </>
            )}
        </div>
    );
});
