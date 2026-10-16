'use client';

import { useDisableScrollPassive } from '@dimensiondev/hooks/useDisableScrollPassive';
import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Dialog, Transition } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { Fragment, memo, useEffect, useState } from 'react';

import { invalidateChatCredentials, useChatCredentials } from '#/hooks/useChatCredentials.js';
import {
    type CredentialProviderInfo,
    deleteChatCredential,
    putChatCredential,
    type StoredCredential,
} from '#/providers/firefly/agent/ChatCredentialsApi.js';

const OKX_API_KEYS_URL = 'https://www.okx.com/account/my-api';
const OKX_API_FAQ_URL = 'https://www.okx.com/help/api-faq';

interface ChatCredentialsModalProps {
    open: boolean;
    /** Provider id from a bind card (e.g. `okx_cex`) — opens straight to its detail view. */
    provider?: string;
    /**
     * A bind card's `authorization.url` value — the parked turn's one-time resume
     * callback. Passed back verbatim when connecting {@link provider}, so the agent
     * resumes the turn that parked for these keys. Not a page to navigate to.
     */
    resumeCallback?: string;
    onClose: () => void;
    onExited?: () => void;
}

function fieldLabel(name: string): string {
    return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * Host-side credential manager. Rendered as a sibling of the chat iframe in
 * ChatEmbed.tsx (not inside it) so its `fixed inset-0` backdrop covers the real
 * browser viewport — an iframe's own `fixed` positioning can only ever fill its
 * own box. The in-chat credential tool just asks the host to open this
 * (apps/chat's requestHostOpenCredentials); everything else — list, connect,
 * disconnect — lives here.
 */
export const ChatCredentialsModal = memo(function ChatCredentialsModal({
    open,
    provider,
    resumeCallback,
    onClose,
    onExited,
}: ChatCredentialsModalProps) {
    const { t } = useLingui();
    const { setRef } = useDisableScrollPassive();
    const { data, error, isLoading } = useChatCredentials(open);

    // `null` is the list view; a provider id is that provider's detail view.
    const [detailProvider, setDetailProvider] = useState<string | null>(provider ?? null);

    // A fresh open re-seeds the view: bind-card opens land on the named
    // provider's detail, a plain open lands on the list.
    useEffect(() => {
        if (open) setDetailProvider(provider ?? null);
    }, [open, provider]);

    const providers = data?.providers ?? [];
    const credentials = data?.credentials ?? [];
    const isConnected = (id: string) => credentials.some((entry) => entry.provider === id);

    const detailInfo = detailProvider ? (providers.find((entry) => entry.provider === detailProvider) ?? null) : null;
    const detailExisting = detailProvider
        ? (credentials.find((entry) => entry.provider === detailProvider) ?? null)
        : null;

    return (
        <Transition.Root show={open} as={Fragment} afterLeave={onExited}>
            <Dialog as="div" className="relative z-modal" onClose={onClose}>
                <Transition.Child
                    as={Fragment}
                    enter="transition-opacity ease-linear duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="transition-opacity ease-linear duration-300"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    {/* Same bg-main/25 + backdrop-blur-sm dimming as ChatHistoryDrawer. */}
                    <div className="fixed inset-0 bg-main/25 backdrop-blur-sm" />
                </Transition.Child>

                <div
                    className="fixed inset-0 flex items-center justify-center p-4"
                    ref={(ref) => {
                        setRef(ref);
                    }}
                >
                    <Transition.Child
                        as={Fragment}
                        enter="transition ease-out duration-200"
                        enterFrom="opacity-0 scale-95"
                        enterTo="opacity-100 scale-100"
                        leave="transition ease-in duration-150"
                        leaveFrom="opacity-100 scale-100"
                        leaveTo="opacity-0 scale-95"
                    >
                        <Dialog.Panel className="flex max-h-[80vh] w-full flex-col overflow-hidden rounded-2xl border border-line bg-primaryBottom md:w-[420px]">
                            <div className="flex items-center gap-3 border-b border-line p-4 md:px-5">
                                {detailProvider ? (
                                    <button
                                        type="button"
                                        onClick={() => setDetailProvider(null)}
                                        aria-label={t`Back`}
                                        className="-ml-1 text-main"
                                    >
                                        <ChevronLeftIcon width={20} height={20} />
                                    </button>
                                ) : null}
                                <Dialog.Title className="text-lg font-bold text-main">
                                    {detailInfo ? detailInfo.label : <Trans>API keys</Trans>}
                                </Dialog.Title>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label={t`Close`}
                                    className="ml-auto text-main"
                                >
                                    <CloseIcon width={20} height={20} />
                                </button>
                            </div>

                            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 md:px-5">
                                {isLoading ? (
                                    <div className="flex flex-1 items-center justify-center py-10">
                                        <LoadingIcon size={24} className="text-second" />
                                    </div>
                                ) : error ? (
                                    <p className="text-sm text-danger">
                                        {error instanceof Error ? error.message : t`Failed to load.`}
                                    </p>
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
                                                    <span className="flex-1 text-sm font-medium text-main">
                                                        {entry.label}
                                                    </span>
                                                    {isConnected(entry.provider) ? (
                                                        <span className="flex items-center gap-1.5 text-xs text-second">
                                                            <span
                                                                className="block size-2 rounded-full bg-success"
                                                                aria-hidden
                                                            />
                                                            <Trans>Connected</Trans>
                                                        </span>
                                                    ) : (
                                                        <span className="text-xs text-second">
                                                            <Trans>Connect</Trans>
                                                        </span>
                                                    )}
                                                    <ChevronRightIcon
                                                        width={16}
                                                        height={16}
                                                        className="shrink-0 text-second"
                                                    />
                                                </button>
                                            </li>
                                        ))}
                                        {providers.length === 0 ? (
                                            <p className="py-6 text-center text-sm text-second">
                                                <Trans>Nothing to configure here.</Trans>
                                            </p>
                                        ) : null}
                                    </ul>
                                )}
                            </div>
                        </Dialog.Panel>
                    </Transition.Child>
                </div>
            </Dialog>
        </Transition.Root>
    );
});

interface CredentialDetailProps {
    info: CredentialProviderInfo | null;
    existing: StoredCredential | null;
    resumeCallback?: string;
    onDone: () => void;
}

const CredentialDetail = memo(function CredentialDetail({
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
                                <LoadingIcon size={14} />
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
                                    className="rounded-lg border border-line bg-primaryBottom px-3 py-2 text-sm text-main outline-none focus:border-main"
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
                    <button
                        type="submit"
                        disabled={!canConnect}
                        className="flex items-center justify-center gap-2 rounded-full bg-main px-4 py-1.5 text-sm font-bold text-primaryBottom disabled:opacity-40"
                    >
                        {busy ? (
                            <>
                                <LoadingIcon size={14} />
                                <Trans>Connecting…</Trans>
                            </>
                        ) : (
                            <Trans>Connect</Trans>
                        )}
                    </button>
                </form>
            )}
        </div>
    );
});
