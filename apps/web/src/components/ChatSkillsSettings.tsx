'use client';

import { AddIcon } from '@dimensiondev/icons/AddIcon';
import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { DocumentTextIcon } from '@dimensiondev/icons/DocumentTextIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Badge } from '@dimensiondev/ui/Badge';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useState } from 'react';

import { enqueueInfoMessage } from '#/helpers/enqueueMessage.js';

type SkillsTab = 'yours' | 'discover';

interface MockSkill {
    name: string;
    description: string;
    updatedAt: string;
}

// Mock data until the agent exposes skills.
function useMockSkills() {
    const { t } = useLingui();
    const yours: MockSkill[] = [
        {
            name: 'market-brief',
            description: t`Summarize the market moves, top movers and news for the tokens you hold.`,
            updatedAt: '2026-10-21',
        },
        {
            name: 'wallet-insights',
            description: t`Read a wallet's balances, recent transfers and PnL before answering questions about it.`,
            updatedAt: '2026-10-14',
        },
        {
            name: 'social-digest',
            description: t`Collect the posts from Farcaster, Lens, Bluesky and X that matter to you into one digest.`,
            updatedAt: '2026-09-15',
        },
    ];
    const discover: MockSkill[] = [
        {
            name: 'token-research',
            description: t`Research a token across on-chain data, holders, social mentions and audits.`,
            updatedAt: '2026-10-02',
        },
        {
            name: 'post-writer',
            description: t`Draft posts in your voice and adapt them to each network's length and format.`,
            updatedAt: '2026-09-28',
        },
        {
            name: 'airdrop-tracker',
            description: t`Check which airdrops your wallets qualify for and what is left to claim.`,
            updatedAt: '2026-09-15',
        },
    ];
    return { yours, discover };
}

function SkillRow({ skill, action }: { skill: MockSkill; action: ReactNode }) {
    const { i18n } = useLingui();
    const date = new Intl.DateTimeFormat(i18n.locale, { month: 'short', day: 'numeric' }).format(
        new Date(skill.updatedAt),
    );

    return (
        <li className="flex items-center gap-3 py-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-lightBg text-main">
                <DocumentTextIcon width={20} height={20} aria-hidden />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-medium font-medium text-main">{skill.name}</span>
                <span className="truncate text-sm text-second">
                    <Trans>from Firefly</Trans> · {skill.description}
                </span>
            </div>
            <span className="hidden shrink-0 text-sm text-second sm:block">{date}</span>
            <div className="flex shrink-0 items-center">{action}</div>
        </li>
    );
}

/** Skills settings: a mock of the Yours / Discover views until the agent supports skills. */
export const ChatSkillsSettings = memo(function ChatSkillsSettings() {
    const { t } = useLingui();
    const { yours, discover } = useMockSkills();
    const [tab, setTab] = useState<SkillsTab>('yours');
    const [query, setQuery] = useState('');

    const keyword = query.trim().toLowerCase();
    const skills = (tab === 'yours' ? yours : discover).filter(
        ({ name, description }) => !keyword || name.includes(keyword) || description.toLowerCase().includes(keyword),
    );
    const comingSoon = t`Skills are still in the works. Stay tuned.`;

    return (
        <>
            <div className="flex items-center gap-3">
                <div className={cn('flex shrink-0 items-center', { '-ml-2 gap-1': tab === 'discover' })}>
                    {tab === 'discover' ? (
                        <IconButton icon={ArrowLeftIcon} label={t`Back`} onClick={() => setTab('yours')} />
                    ) : null}
                    <h3 className="text-base font-bold text-main">
                        {tab === 'discover' ? <Trans>Discover skills</Trans> : <Trans>Skills</Trans>}
                    </h3>
                </div>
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
                <IconButton icon={AddIcon} label={t`Add`} onClick={() => enqueueInfoMessage(comingSoon)} />
            </div>

            {tab === 'yours' && !keyword ? (
                <div className="mt-4 flex flex-col items-start gap-3 rounded-2xl bg-lightBg p-5">
                    <div className="flex flex-col gap-1">
                        <span className="text-medium font-bold text-main">
                            <Trans>Add your first skills</Trans>
                        </span>
                        <span className="text-sm text-second">
                            <Trans>
                                Skills teach Firefly AI how you work. Add them from Discover, or create your own.
                            </Trans>
                        </span>
                    </div>
                    <ActionButton size="sm" variant="secondary" onClick={() => setTab('discover')}>
                        <Trans>Discover skills</Trans>
                    </ActionButton>
                </div>
            ) : null}

            <div className="mt-5 flex items-center gap-2">
                <span className="text-medium font-bold text-main">
                    <Trans>From Firefly</Trans>
                </span>
                <Badge>{skills.length}</Badge>
            </div>

            {skills.length ? (
                <ul className="flex flex-col divide-y divide-line">
                    {skills.map((skill) => (
                        <SkillRow
                            key={skill.name}
                            skill={skill}
                            action={
                                tab === 'yours' ? (
                                    <IconButton
                                        icon={MoreIcon}
                                        label={t`More`}
                                        className="text-second"
                                        onClick={() => enqueueInfoMessage(comingSoon)}
                                    />
                                ) : (
                                    <ActionButton
                                        size="sm"
                                        variant="secondary"
                                        onClick={() => enqueueInfoMessage(comingSoon)}
                                    >
                                        <Trans>Add</Trans>
                                    </ActionButton>
                                )
                            }
                        />
                    ))}
                </ul>
            ) : (
                <div className="flex items-center justify-center py-10">
                    <NoResultsFallback size="sm" icon={false} message={t`No skills found.`} />
                </div>
            )}
        </>
    );
});
