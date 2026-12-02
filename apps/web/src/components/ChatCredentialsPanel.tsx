'use client';

import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { WarningTriangleIcon } from '@dimensiondev/icons/WarningTriangleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Alert, AlertDescription } from '@dimensiondev/ui/Alert';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useEffect, useState } from 'react';

import { invalidateChatCredentials, useChatCredentials } from '#/hooks/useChatCredentials.js';
import {
    type CredentialProviderInfo,
    deleteChatCredential,
    putChatCredential,
    type StoredCredential,
} from '#/providers/firefly/agent/ChatCredentialsApi.js';

const OKX_API_KEYS_URL = 'https://www.okx.com/account/my-api';
const OKX_API_FAQ_URL = 'https://www.okx.com/help/api-faq';

interface ChatCredentialsPanelProps {
    /** Fetches the credentials and re-seeds the view each time it turns true. */
    active: boolean;
    /** Provider id from a bind card (e.g. `okx_cex`) — opens straight to its detail view. */
    provider?: string;
    /**
     * A bind card's `authorization.url` value — the parked turn's one-time resume
     * callback. Passed back verbatim when connecting {@link provider}, so the agent
     * resumes the turn that parked for these keys. Not a page to navigate to.
     */
    resumeCallback?: string;
    /** Renders the title row; `onBack` is set while a provider's detail view is open. */
    renderHeader: (header: { title: ReactNode; onBack?: () => void }) => ReactNode;
    bodyClassName?: string;
}

function fieldLabel(name: string): string {
    return name.charAt(0).toUpperCase() + name.slice(1);
}

/** The API key list and per-provider connect/disconnect view of ChatCredentialsModal. */
export const ChatCredentialsPanel = memo(function ChatCredentialsPanel({
    active,
    provider,
    resumeCallback,
    renderHeader,
    bodyClassName,
}: ChatCredentialsPanelProps) {
    const { t } = useLingui();
    const { data, error, isLoading, isFetching, refetch } = useChatCredentials(active);

    // `null` is the list view; a provider id is that provider's detail view.
    const [detailProvider, setDetailProvider] = useState<string | null>(provider ?? null);

    // A fresh open re-seeds the view: bind-card opens land on the named
    // provider's detail, a plain open lands on the list.
    useEffect(() => {
        if (active) setDetailProvider(provider ?? null);
    }, [active, provider]);

    const providers = data?.providers ?? [];
    const credentials = data?.credentials ?? [];
    const isConnected = (id: string) => credentials.some((entry) => entry.provider === id);

    const detailInfo = detailProvider ? (providers.find((entry) => entry.provider === detailProvider) ?? null) : null;
    const detailExisting = detailProvider
        ? (credentials.find((entry) => entry.provider === detailProvider) ?? null)
        : null;

    return (
        <>
            {renderHeader({
                title: detailInfo ? detailInfo.label : <Trans>API keys</Trans>,
                onBack: detailProvider ? () => setDetailProvider(null) : undefined,
            })}

            <div className={bodyClassName}>
                {isLoading ? (
                    <div className="flex flex-1 items-center justify-center py-10">
                        <LoadingIcon size="lg" className="text-second" />
                    </div>
                ) : error ? (
                    <LoadErrorFallback
                        size="md"
                        description={error.message}
                        retrying={isFetching}
                        onRetry={() => void refetch()}
                    />
                ) : detailProvider ? (
                    <CredentialDetail
                        key={detailProvider}
                        info={detailInfo}
                        existing={detailExisting}
                        resumeCallback={detailProvider === provider ? resumeCallback : undefined}
                        onDone={() => {
                            invalidateChatCredentials();
                            setDetailProvider(null);
                        }}
                    />
                ) : (
                    <ul className="flex flex-col">
                        {providers.map((entry) => (
                            <li key={entry.provider}>
                                <button
                                    type="button"
                                    onClick={() => setDetailProvider(entry.provider)}
                                    className="flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left hover:bg-lightBg"
                                >
                                    <span className="flex-1 text-sm font-medium text-main">{entry.label}</span>
                                    {isConnected(entry.provider) ? (
                                        <span className="flex items-center gap-1.5 text-xs text-second">
                                            <span className="block size-2 rounded-full bg-success" aria-hidden />
                                            <Trans>Connected</Trans>
                                        </span>
                                    ) : (
                                        <span className="text-xs text-second">
                                            <Trans>Connect</Trans>
                                        </span>
                                    )}
                                    <ChevronRightIcon width={16} height={16} className="shrink-0 text-second" />
                                </button>
                            </li>
                        ))}
                        {providers.length === 0 ? (
                            <NoResultsFallback size="sm" message={<Trans>Nothing to configure</Trans>} />
                        ) : null}
                    </ul>
                )}
            </div>
        </>
    );
});

interface CredentialDetailProps {
    info: CredentialProviderInfo | null;
    existing: StoredCredential | null;
    resumeCallback?: string;
    onDone: () => void;
}

export const CredentialDetail = memo(function CredentialDetail({
    info,
    existing,
    resumeCallback,
    onDone,
}: CredentialDetailProps) {
    const { t } = useLingui();
    const [fields, setFields] = useState<Record<string, string>>({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!info) {
        return (
            <p className="text-sm text-danger">
                <Trans>This service can&apos;t be configured here.</Trans>
            </p>
        );
    }

    const allFields = [...info.requiredFields, ...info.optionalFields];
    const canConnect = !busy && info.requiredFields.every((name) => (fields[name] ?? '').trim().length > 0);
    const updatedAt = existing ? new Date(existing.updatedAt).toLocaleDateString() : '';

    const handleConnect = async () => {
        if (!canConnect) return;
        setBusy(true);
        setError(null);

        try {
            const trimmed = Object.fromEntries(
                allFields
                    .map((name) => [name, (fields[name] ?? '').trim()] as const)
                    .filter(([, value]) => value.length > 0),
            );
            await putChatCredential(info.provider, trimmed, resumeCallback);
            onDone();
        } catch (cause: unknown) {
            setError(cause instanceof Error ? cause.message : t`Could not save. Try again.`);
        } finally {
            setBusy(false);
        }
    };

    const handleDisconnect = async () => {
        setBusy(true);
        setError(null);

        try {
            await deleteChatCredential(info.provider);
            onDone();
        } catch (cause: unknown) {
            setError(cause instanceof Error ? cause.message : t`Could not disconnect. Try again.`);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="flex flex-col gap-4">
            {existing ? (
                <>
                    <p className="text-xs text-second">
                        <Trans>Only you can use these keys. They are never shown again after they are saved.</Trans>
                    </p>
                    <dl className="flex flex-col gap-2 rounded-lg border border-line p-3">
                        {Object.entries(existing.fields).map(([name, value]) => (
                            <div key={name} className="flex items-center justify-between gap-4 text-xs">
                                <dt className="text-second">{fieldLabel(name)}</dt>
                                <dd className="font-mono text-main">{value}</dd>
                            </div>
                        ))}
                    </dl>
                    <p className="text-xs text-second">
                        <Trans>Updated {updatedAt}</Trans>
                    </p>
                    {error ? <p className="text-xs text-danger">{error}</p> : null}
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDisconnect()}
                        className="flex items-center justify-center gap-2 rounded-full border border-danger px-4 py-1.5 text-sm font-bold text-danger disabled:opacity-40"
                    >
                        {busy ? (
                            <>
                                <LoadingIcon size="sm" />
                                <Trans>Disconnecting…</Trans>
                            </>
                        ) : (
                            <Trans>Disconnect</Trans>
                        )}
                    </button>
                </>
            ) : (
                <form
                    className="flex flex-col gap-4"
                    onSubmit={(event) => {
                        event.preventDefault();
                        void handleConnect();
                    }}
                >
                    <p className="text-xs text-second">
                        <Trans>Only you can use these keys. They are never shown again after they are saved.</Trans>
                    </p>
                    {info.provider === 'okx_cex' ? (
                        <Alert variant="warn">
                            <WarningTriangleIcon />
                            <AlertDescription>
                                <Trans>
                                    OKX trading currently runs on OKX Demo Trading with simulated funds. Use an API key
                                    created under Demo Trading, as live trading keys do not work here.
                                </Trans>
                            </AlertDescription>
                        </Alert>
                    ) : null}
                    {allFields.map((name) => {
                        const optional = !info.requiredFields.includes(name);
                        const label = fieldLabel(name);
                        return (
                            <label key={name} className="flex flex-col gap-1">
                                <span className="text-xs text-second">{optional ? t`${label} (optional)` : label}</span>
                                <input
                                    type="password"
                                    autoComplete="off"
                                    spellCheck={false}
                                    value={fields[name] ?? ''}
                                    onChange={(event) =>
                                        setFields((current) => ({ ...current, [name]: event.target.value }))
                                    }
                                    className="rounded-lg border border-main border-opacity-40 bg-primaryBottom px-3 py-2 text-base text-main outline-none focus:border-main md:text-sm"
                                />
                            </label>
                        );
                    })}
                    {info.provider === 'okx_cex' ? (
                        <ul className="list-disc space-y-1 pl-4 text-xs">
                            <li>
                                <a
                                    href={OKX_API_KEYS_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-link underline-offset-2 hover:underline"
                                >
                                    <Trans>Create an API key on OKX</Trans>
                                </a>
                            </li>
                            <li>
                                <a
                                    href={OKX_API_FAQ_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-link underline-offset-2 hover:underline"
                                >
                                    <Trans>OKX API FAQ</Trans>
                                </a>
                            </li>
                        </ul>
                    ) : null}
                    {error ? <p className="text-xs text-danger">{error}</p> : null}
                    <ActionButton type="submit" disabled={!canConnect} className="flex-none gap-2">
                        {busy ? (
                            <>
                                <LoadingIcon size="sm" />
                                <Trans>Connecting…</Trans>
                            </>
                        ) : (
                            <Trans>Connect</Trans>
                        )}
                    </ActionButton>
                </form>
            )}
        </div>
    );
});
