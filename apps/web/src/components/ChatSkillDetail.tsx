'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { WarningTriangleIcon } from '@dimensiondev/icons/WarningTriangleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Alert, AlertDescription } from '@dimensiondev/ui/Alert';
import { Badge } from '@dimensiondev/ui/Badge';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Switch } from '@dimensiondev/ui/Switch';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { ChatSettingsRow } from '#/components/ChatSettingsRow.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { skillInstallSource } from '#/helpers/chatSkills.js';
import { invalidateChatSkills, useChatSkill } from '#/hooks/useChatSkills.js';
import {
    type ChatSkillVersionSummary,
    deleteChatSkill,
    publishChatSkill,
    setChatSkillMode,
} from '#/providers/firefly/agent/ChatSkillsApi.js';

function useSkillMutation() {
    const { t } = useLingui();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = async (action: () => Promise<unknown>) => {
        setBusy(true);
        setError(null);

        try {
            await action();
            await invalidateChatSkills();
            return true;
        } catch (cause: unknown) {
            setError(cause instanceof Error ? cause.message : t`Could not save. Try again.`);
            return false;
        } finally {
            setBusy(false);
        }
    };

    return { busy, error, run };
}

function VersionStatus({ status }: { status: ChatSkillVersionSummary['status'] }) {
    if (status === 'active')
        return (
            <Badge tone="success">
                <Trans>Live</Trans>
            </Badge>
        );
    if (status === 'draft')
        return (
            <Badge tone="warn">
                <Trans>Draft</Trans>
            </Badge>
        );
    return null;
}

/** One skill: its text and files, which version is live, how it applies, and delete. */
export const ChatSkillDetail = memo(function ChatSkillDetail({ name, onBack }: { name: string; onBack: () => void }) {
    const { t, i18n } = useLingui();
    const [selected, setSelected] = useState<number | undefined>(undefined);
    const detail = useChatSkill(name, selected);
    const { busy, error, run } = useSkillMutation();
    // The heading of the version on screen, which may not be the live one.
    const title = detail.data?.version.title;

    const header = (
        <div className="-ml-2 flex items-center gap-1">
            <IconButton icon={ArrowLeftIcon} label={t`Back`} onClick={onBack} />
            <h3 className="min-w-0 truncate text-base font-bold text-main">{title ?? name}</h3>
            {title ? <span className="shrink-0 font-mono text-xs text-second">/{name}</span> : null}
            {detail.data?.skill.status === 'draft' ? (
                <Badge tone="warn">
                    <Trans>Draft</Trans>
                </Badge>
            ) : null}
        </div>
    );

    if (!detail.data) {
        return (
            <div className="flex flex-col">
                {header}
                {detail.error ? (
                    <NoResultsFallback
                        size="md"
                        message={<Trans>Failed to load this skill.</Trans>}
                        description={detail.error.message}
                        action={
                            <ActionButton size="sm" variant="secondary" onClick={() => void detail.refetch()}>
                                <Trans>Retry</Trans>
                            </ActionButton>
                        }
                    />
                ) : (
                    <div className="flex justify-center py-10">
                        <LoadingIcon size="md" />
                    </div>
                )}
            </div>
        );
    }

    const { skill, versions, version } = detail.data;
    const source = skillInstallSource(skill);
    // Agent may omit or send a non-ISO createdAt; Intl.format throws RangeError on Invalid Date.
    const savedAt = (() => {
        const time = Date.parse(version.createdAt);
        if (!Number.isFinite(time)) return null;
        return new Intl.DateTimeFormat(i18n.locale, { dateStyle: 'medium' }).format(time);
    })();

    const confirmDelete = async () => {
        const confirmed = await openAndWaitForCloseConfirmModal({
            title: <Trans>Delete skill “{name}”?</Trans>,
            content: (
                <p className="text-medium text-main">
                    <Trans>Every version of this skill is deleted. This can&apos;t be undone.</Trans>
                </p>
            ),
            variant: 'danger',
            enableCancelButton: true,
            confirmButtonText: <Trans>Delete</Trans>,
        });
        if (confirmed && (await run(() => deleteChatSkill(name)))) onBack();
    };

    return (
        <div className="flex flex-col">
            {header}
            <p className="pt-1 text-sm text-second">
                {source ? (
                    <Trans>
                        Installed from <span className="break-all font-mono text-xs">{source}</span>
                    </Trans>
                ) : (
                    <Trans>Written by you</Trans>
                )}
            </p>
            <p className="pt-3 text-sm text-main">{version.description || skill.description}</p>
            {skill.argumentHint ? (
                <p className="pt-2 text-sm text-second">
                    <Trans>
                        Use it with{' '}
                        <code className="rounded bg-lightBg px-1 py-0.5 font-mono text-xs text-main">
                            /{name} {skill.argumentHint}
                        </code>
                    </Trans>
                </p>
            ) : null}

            <ChatSettingsRow
                label={<Trans>Use automatically</Trans>}
                description={
                    <Trans>
                        When on, Firefly AI loads this skill whenever a request matches it. When off, it only finds it
                        by searching, or when you type /{name}.
                    </Trans>
                }
            >
                <Switch
                    checked={skill.applicationMode === 'on-demand'}
                    disabled={busy}
                    aria-label={t`Use automatically`}
                    onChange={(checked) => void run(() => setChatSkillMode(name, checked ? 'on-demand' : 'deferred'))}
                />
            </ChatSettingsRow>

            <section className="flex flex-col gap-2 border-t border-line pt-4">
                <h4 className="text-medium font-bold text-main">
                    <Trans>Versions</Trans>
                </h4>
                <ul className="flex flex-wrap gap-2">
                    {versions.map((entry) => (
                        <li key={entry.version}>
                            <button
                                type="button"
                                aria-pressed={entry.version === version.version}
                                className={cn(
                                    'flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-sm text-main',
                                    { 'bg-lightBg font-bold': entry.version === version.version },
                                )}
                                onClick={() => setSelected(entry.version)}
                            >
                                <Trans>v{entry.version}</Trans>
                                <VersionStatus status={entry.status} />
                            </button>
                        </li>
                    ))}
                </ul>
                {savedAt ? (
                    <p className="text-xs text-second">
                        <Trans>Saved {savedAt}</Trans>
                    </p>
                ) : null}

                {version.warnings.length ? (
                    <Alert variant="warn">
                        <WarningTriangleIcon />
                        <AlertDescription>
                            <ul className="flex flex-col gap-1">
                                {version.warnings.map((warning) => (
                                    <li key={warning}>{warning}</li>
                                ))}
                            </ul>
                        </AlertDescription>
                    </Alert>
                ) : null}

                {version.instructions ? (
                    <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-lightBg p-3 font-mono text-xs leading-5 text-main">
                        {version.instructions}
                    </pre>
                ) : null}

                {version.files.length ? (
                    <ul className="flex flex-col gap-1 text-xs text-second">
                        {version.files.map((file) => (
                            <li key={file.path} className="flex justify-between gap-4 font-mono">
                                <span className="truncate">{file.path}</span>
                                <span className="shrink-0">{i18n.number(file.size)} B</span>
                            </li>
                        ))}
                    </ul>
                ) : null}

                {version.status !== 'active' ? (
                    <ActionButton
                        size="sm"
                        className="self-start"
                        loading={busy}
                        onClick={() => void run(() => publishChatSkill(name, version.version))}
                    >
                        {version.status === 'draft' ? (
                            <Trans>Publish v{version.version}</Trans>
                        ) : (
                            <Trans>Roll back to v{version.version}</Trans>
                        )}
                    </ActionButton>
                ) : null}
            </section>

            {error ? <p className="pt-3 text-xs text-danger">{error}</p> : null}

            <div className="mt-6 border-t border-line pt-4">
                <ActionButton size="sm" variant="danger" disabled={busy} onClick={() => void confirmDelete()}>
                    <Trans>Delete skill</Trans>
                </ActionButton>
            </div>
        </div>
    );
});
