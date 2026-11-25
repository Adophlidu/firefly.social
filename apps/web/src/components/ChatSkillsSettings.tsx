'use client';

import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { DocumentTextIcon } from '@dimensiondev/icons/DocumentTextIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Badge } from '@dimensiondev/ui/Badge';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useState } from 'react';

import { ChatSkillDetail } from '#/components/ChatSkillDetail.js';
import { ChatSkillsAgentInput } from '#/components/ChatSkillsAgentInput.js';
import { isValidSkillName, skillFrontmatterDescription, skillInstallSource } from '#/helpers/chatSkills.js';
import { invalidateChatSkills, useChatSkills } from '#/hooks/useChatSkills.js';
import { type ChatSkill, createChatSkill } from '#/providers/firefly/agent/ChatSkillsApi.js';

/** `list`, the create form, or one skill by name. */
type SkillsView = { kind: 'list' } | { kind: 'create' } | { kind: 'skill'; name: string };

const fieldClassName =
    'rounded-lg border border-main border-opacity-40 bg-primaryBottom px-3 py-2 text-sm text-main outline-none focus:border-main';

function Field({ label, hint, children }: { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
    return (
        <label className="flex flex-col gap-1">
            <span className="text-xs text-second">{label}</span>
            {children}
            {hint ? <span className="text-xs text-second">{hint}</span> : null}
        </label>
    );
}

const SkillForm = memo(function SkillForm({
    onBack,
    onCreated,
}: {
    onBack: () => void;
    onCreated: (name: string) => void;
}) {
    const { t } = useLingui();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [instructions, setInstructions] = useState('');
    const [argumentHint, setArgumentHint] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const trimmedName = name.trim();
    const command = `/${trimmedName || t`name`}`;
    const nameInvalid = trimmedName.length > 0 && !isValidSkillName(trimmedName);
    // A pasted SKILL.md may carry its own `description:`; the field then only overrides it.
    const frontmatterDescription = skillFrontmatterDescription(instructions);
    const canSave =
        !busy &&
        isValidSkillName(trimmedName) &&
        (description.trim().length > 0 || frontmatterDescription !== null) &&
        instructions.trim().length > 0;

    const save = async () => {
        if (!canSave) return;
        setBusy(true);
        setError(null);

        try {
            const summary = description.trim();
            const hint = argumentHint.trim();
            const created = await createChatSkill({
                name: trimmedName,
                instructions: instructions.trim(),
                ...(summary ? { description: summary } : {}),
                ...(hint ? { argumentHint: hint } : {}),
            });
            await invalidateChatSkills();
            onCreated(created.name);
        } catch (cause: unknown) {
            setError(cause instanceof Error ? cause.message : t`Could not save. Try again.`);
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="flex flex-col">
            <div className="-ml-2 flex items-center gap-1">
                <IconButton icon={ArrowLeftIcon} label={t`Back`} onClick={onBack} />
                <h3 className="text-base font-bold text-main">
                    <Trans>New skill</Trans>
                </h3>
            </div>
            <form
                className="mt-3 flex flex-col gap-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    void save();
                }}
            >
                <Field
                    label={<Trans>Name</Trans>}
                    hint={
                        nameInvalid ? (
                            <span className="text-danger">
                                <Trans>Use lowercase letters, digits and hyphens, up to 40 characters.</Trans>
                            </span>
                        ) : (
                            <Trans>You can call it in a chat with {command}.</Trans>
                        )
                    }
                >
                    <input
                        value={name}
                        maxLength={40}
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="weekly-report"
                        onChange={(event) => setName(event.target.value.toLowerCase())}
                        className={fieldClassName}
                    />
                </Field>
                <Field
                    label={<Trans>When to use it</Trans>}
                    hint={
                        frontmatterDescription && !description.trim() ? (
                            <Trans>Taken from the instructions' frontmatter. Type here to override it.</Trans>
                        ) : (
                            <Trans>Firefly AI reads this to decide when the skill applies.</Trans>
                        )
                    }
                >
                    <input
                        value={description}
                        placeholder={frontmatterDescription ?? t`When I ask for a weekly report.`}
                        onChange={(event) => setDescription(event.target.value)}
                        className={fieldClassName}
                    />
                </Field>
                <Field
                    label={<Trans>Instructions</Trans>}
                    hint={
                        <Trans>
                            You can paste a whole SKILL.md. Its description and argument-hint frontmatter fill the
                            fields here, and a # heading becomes the skill's display name.
                        </Trans>
                    }
                >
                    <textarea
                        value={instructions}
                        rows={10}
                        placeholder={t`What Firefly AI should do, step by step. Markdown works.`}
                        onChange={(event) => setInstructions(event.target.value)}
                        className={cn(fieldClassName, 'resize-y font-mono text-xs leading-5')}
                    />
                </Field>
                <Field
                    label={<Trans>Arguments (optional)</Trans>}
                    hint={<Trans>Shown after {command} as a hint, such as [token] [days].</Trans>}
                >
                    <input
                        value={argumentHint}
                        maxLength={100}
                        autoComplete="off"
                        placeholder="[token] [days]"
                        onChange={(event) => setArgumentHint(event.target.value)}
                        className={fieldClassName}
                    />
                </Field>
                {error ? <p className="text-xs text-danger">{error}</p> : null}
                <ActionButton type="submit" size="sm" className="self-start" disabled={!canSave} loading={busy}>
                    <Trans>Save skill</Trans>
                </ActionButton>
            </form>
        </div>
    );
});

function SkillRow({ skill, onOpen }: { skill: ChatSkill; onOpen: () => void }) {
    const { i18n } = useLingui();
    const updatedAt = Date.parse(skill.updatedAt);
    const date = Number.isFinite(updatedAt)
        ? new Intl.DateTimeFormat(i18n.locale, { month: 'short', day: 'numeric' }).format(updatedAt)
        : null;
    const source = skillInstallSource(skill);

    return (
        <li>
            <button type="button" className="flex w-full items-center gap-3 py-3 text-left" onClick={onOpen}>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-lightBg text-main">
                    <DocumentTextIcon width={20} height={20} aria-hidden />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-center gap-2">
                        <span className="truncate text-medium font-medium text-main">{skill.title ?? skill.name}</span>
                        {skill.title ? (
                            <span className="shrink-0 font-mono text-xs text-second">/{skill.name}</span>
                        ) : null}
                        {skill.status === 'draft' ? (
                            <Badge tone="warn">
                                <Trans>Draft</Trans>
                            </Badge>
                        ) : null}
                    </span>
                    <span className="truncate text-sm text-second">
                        {source ? <Trans>Installed</Trans> : <Trans>Written by you</Trans>} · {skill.description}
                    </span>
                </div>
                {date ? <span className="hidden shrink-0 text-sm text-second sm:block">{date}</span> : null}
                <ChevronRightIcon width={18} height={18} className="shrink-0 text-second" aria-hidden />
            </button>
        </li>
    );
}

/** The user's own skills: list, write one, and open one to publish, switch mode or delete it. */
export const ChatSkillsSettings = memo(function ChatSkillsSettings() {
    const { t } = useLingui();
    const skills = useChatSkills();
    const [view, setView] = useState<SkillsView>({ kind: 'list' });
    const [query, setQuery] = useState('');

    if (view.kind === 'create') {
        return (
            <SkillForm
                onBack={() => setView({ kind: 'list' })}
                onCreated={(name) => setView({ kind: 'skill', name })}
            />
        );
    }
    if (view.kind === 'skill') {
        return <ChatSkillDetail name={view.name} onBack={() => setView({ kind: 'list' })} />;
    }

    const all = skills.data?.skills ?? [];
    const keyword = query.trim().toLowerCase();
    const visible = all.filter(
        ({ name, title, description }) =>
            !keyword ||
            name.includes(keyword) ||
            !!title?.toLowerCase().includes(keyword) ||
            description.toLowerCase().includes(keyword),
    );

    return (
        <div className="flex h-full min-h-0 flex-col">
            <div className="flex shrink-0 items-center gap-3">
                <h3 className="shrink-0 text-base font-bold text-main">
                    <Trans>Skills</Trans>
                </h3>
                <div className="flex h-9 min-w-0 flex-1 items-center rounded-xl bg-lightBg px-3 text-main">
                    <SearchIcon width={18} height={18} className="shrink-0" />
                    <SearchInput
                        className="h-8"
                        aria-label={t`Search skills`}
                        placeholder={t`Search`}
                        value={query}
                        onChange={(ev) => setQuery(ev.currentTarget.value)}
                        onClear={() => setQuery('')}
                    />
                </div>
                <IconButton icon={AddIcon} label={t`New skill`} onClick={() => setView({ kind: 'create' })} />
            </div>
            <p className="shrink-0 pt-1 text-sm text-second">
                <Trans>
                    Skills teach Firefly AI how you work. Describe one or paste a skill link below, or write it yourself
                    with +.
                </Trans>
            </p>

            {/* Vertical scroll only, like Memory: the composer stays pinned below the list. */}
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
                {skills.isLoading ? (
                    <div className="flex justify-center py-10">
                        <LoadingIcon size="md" />
                    </div>
                ) : skills.error ? (
                    <NoResultsFallback
                        size="md"
                        message={<Trans>Failed to load skills.</Trans>}
                        description={skills.error.message}
                        action={
                            <ActionButton size="sm" variant="secondary" onClick={() => void skills.refetch()}>
                                <Trans>Retry</Trans>
                            </ActionButton>
                        }
                    />
                ) : !all.length ? (
                    <NoResultsFallback
                        size="md"
                        icon={<DocumentTextIcon />}
                        message={<Trans>Add your first skill</Trans>}
                        description={
                            <Trans>
                                Write the steps you want Firefly AI to follow, or ask it in a chat to save what you just
                                did as a skill.
                            </Trans>
                        }
                        action={
                            <ActionButton size="sm" variant="secondary" onClick={() => setView({ kind: 'create' })}>
                                <Trans>New skill</Trans>
                            </ActionButton>
                        }
                    />
                ) : (
                    <>
                        <div className="mt-5 flex items-center gap-2">
                            <span className="text-medium font-bold text-main">
                                <Trans>Your skills</Trans>
                            </span>
                            <Badge>{all.length}</Badge>
                        </div>
                        {visible.length ? (
                            <ul className="flex flex-col divide-y divide-line">
                                {visible.map((skill) => (
                                    <SkillRow
                                        key={skill.id}
                                        skill={skill}
                                        onOpen={() => setView({ kind: 'skill', name: skill.name })}
                                    />
                                ))}
                            </ul>
                        ) : (
                            <NoResultsFallback size="md" icon={<SearchIcon />} message={t`No skills found.`} />
                        )}
                    </>
                )}
            </div>
            <ChatSkillsAgentInput />
        </div>
    );
});
