'use client';

import { Modal } from '@dimensiondev/ui/Modal';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

import { type CredentialProviderInfo, getCredentials, putCredential, type StoredCredential } from '#/lib/api.js';

const OKX_API_KEYS_URL = 'https://www.okx.com/account/my-api';
const OKX_API_FAQ_URL = 'https://www.okx.com/help/api-faq';

interface CredentialFormDialogProps {
    /** Provider id from a bind card (e.g. `okx_cex`); `null` keeps the dialog closed. */
    provider: string | null;
    /**
     * A bind card's `authorization.url` value — the parked turn's one-time
     * resume callback. Passed back verbatim on save so the agent resumes it.
     */
    resumeCallback?: string;
    onClose: () => void;
    onSaved: (result: { label: string; resumed: boolean }) => void;
}

function fieldLabel(name: string): string {
    return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * Renders one credential provider's form from the server registry
 * (`GET /api/credentials`) and stores it with `PUT /api/credentials/:provider`.
 * Opened from an {@link AuthorizationCard} bind card; on save the agent resumes
 * the parked turn on its own, so this only has to close.
 */
export const CredentialFormDialog = memo(function CredentialFormDialog({
    provider,
    resumeCallback,
    onClose,
    onSaved,
}: CredentialFormDialogProps) {
    const { t } = useLingui();
    const [info, setInfo] = useState<CredentialProviderInfo | null>(null);
    const [existing, setExisting] = useState<StoredCredential | null>(null);
    const [fields, setFields] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!provider) return;
        let cancelled = false;
        setInfo(null);
        setExisting(null);
        setFields({});
        setError(null);
        setLoading(true);
        getCredentials()
            .then((result) => {
                if (cancelled) return;
                const match = result.providers.find((entry) => entry.provider === provider) ?? null;
                setInfo(match);
                setExisting(result.credentials.find((entry) => entry.provider === provider) ?? null);
                if (!match) setError(t`This service can't be configured here.`);
            })
            .catch((cause: unknown) => {
                if (cancelled) return;
                setError(cause instanceof Error ? cause.message : t`Could not load the form. Try again.`);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [provider, t]);

    const allFields = info ? [...info.requiredFields, ...info.optionalFields] : [];
    const canSubmit =
        !!provider &&
        !!info &&
        !submitting &&
        info.requiredFields.every((name) => (fields[name] ?? '').trim().length > 0);

    const handleSubmit = async () => {
        if (!provider || !info || !canSubmit) return;
        setSubmitting(true);
        setError(null);

        try {
            const trimmed = Object.fromEntries(
                allFields
                    .map((name) => [name, (fields[name] ?? '').trim()] as const)
                    .filter(([, value]) => value.length > 0),
            );
            const result = await putCredential(provider, trimmed, resumeCallback);
            onSaved({ label: result.credential.label, resumed: Boolean(result.resumed) });
            onClose();
        } catch (cause: unknown) {
            setError(cause instanceof Error ? cause.message : t`Could not save. Try again.`);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Modal
            open={provider !== null}
            onClose={onClose}
            className="w-[calc(100%-40px)] text-left md:w-[420px]"
            title={info ? info.label : <Trans>Add API key</Trans>}
            enableClose
            enableBackdrop={false}
        >
            <form
                className="flex flex-col gap-4 text-left"
                onSubmit={(event) => {
                    event.preventDefault();
                    void handleSubmit();
                }}
            >
                {loading ? (
                    <p className="text-sm text-second">
                        <Trans>Loading…</Trans>
                    </p>
                ) : null}

                {!loading && info ? (
                    <>
                        <p className="text-xs text-second">
                            <Trans>Only you can use these keys. They are never shown again after they are saved.</Trans>
                        </p>
                        {allFields.map((name) => {
                            const optional = !info.requiredFields.includes(name);
                            const label = fieldLabel(name);
                            return (
                                <label key={name} className="flex flex-col gap-1">
                                    <span className="text-xs text-second">
                                        {optional ? t`${label} (optional)` : label}
                                    </span>
                                    <input
                                        type="password"
                                        autoComplete="off"
                                        spellCheck={false}
                                        value={fields[name] ?? ''}
                                        placeholder={existing?.fields[name] ?? ''}
                                        onChange={(event) =>
                                            setFields((current) => ({ ...current, [name]: event.target.value }))
                                        }
                                        className="rounded-lg border border-line bg-primaryBottom px-3 py-2 text-sm text-main outline-none focus:border-main"
                                    />
                                </label>
                            );
                        })}
                        {provider === 'okx_cex' ? (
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
                    </>
                ) : null}

                {error ? <p className="text-xs text-danger">{error}</p> : null}

                <div className="mt-1 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full px-4 py-1.5 text-sm font-bold text-main hover:bg-lightBg"
                    >
                        <Trans>Cancel</Trans>
                    </button>
                    <button
                        type="submit"
                        disabled={!canSubmit}
                        className="rounded-full bg-main px-4 py-1.5 text-sm font-bold text-primaryBottom disabled:opacity-40"
                    >
                        {submitting ? <Trans>Saving…</Trans> : <Trans>Save</Trans>}
                    </button>
                </div>
            </form>
        </Modal>
    );
});
